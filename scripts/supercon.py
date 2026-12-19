"""Rebuild the superconductivity snapshots. Run in ai-bussei with an external download cache."""
import csv
from decimal import Decimal
import gzip
import hashlib
import io
import json
import math
import pickletools
import numpy as np
import re
import sys
import zipfile
from collections import Counter, defaultdict
from fractions import Fraction
from pathlib import Path
from statistics import median
from urllib.request import urlopen

cache = Path(sys.argv[1])
cache.mkdir(parents=True, exist_ok=True)
output = Path("data/lab")
sources = {
    "lee.zip": ("https://zenodo.org/api/records/14052692/files/Supplementary_1.zip/content",
                "55734da88349fadabf208dc55f4e3601f614b003b65bda15655430fe0b320e3b"),
    "uci.zip": ("https://archive.ics.uci.edu/static/public/464/superconductivty+data.zip",
                "87f4490d73390ff94ee01dbf0d7d32abc80b22f2c803d471765cfc46a9f6371e"),
    "nims.csv": ("https://mdr.nims.go.jp/filesets/b737b44a-b07a-4853-9378-8ba63f644e79/download",
                 "13a18935213c570bb06d1f7ba4aa209abe535b37eaae3c8dafa382b4bb8efc52"),
}
for name, (url, digest) in sources.items():
    path = cache / name
    if not path.exists():
        payload = urlopen(url, timeout=180).read()
        if hashlib.sha256(payload).hexdigest() != digest:
            raise ValueError(url)
        path.write_bytes(payload)
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(name)

symbols = "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr".split()
term = r"([A-Z][a-z]?)(\d*(?:\.\d+)?)"
records = defaultdict(list)
counts = defaultdict(Counter)


def add(source, formula, value, pressure, rowid, doi=""):
    # Compare exact rational atomic fractions, including proportionally scaled formulae.
    c = counts[source]
    if not math.isfinite(value) or not 0 < value <= 300:
        c['temperature'] += 1
        return
    f = re.sub(r"\s+", "", formula)
    if not re.fullmatch("(?:" + term + ")+", f):
        c['formula'] += 1
        return
    atoms = {}
    for el, raw in re.findall(term, f):
        n = Fraction(raw or 1)
        if el not in symbols or el in atoms or not 0 < n <= 1000:
            c['formula'] += 1
            return
        atoms[el] = n
    amount = sum(atoms.values())
    key = tuple(sorted((el, n / amount) for el, n in atoms.items()))
    records[key].append([source, f, value, pressure, rowid, doi])
    c['used'] += 1


with zipfile.ZipFile(cache / 'uci.zip') as z:
    for i, r in enumerate(csv.DictReader(io.TextIOWrapper(z.open("unique_m.csv"))), 1):
        f = ''.join(k + (format(Decimal(v), 'f') if float(v) != 1 else '') for k, v in r.items()
                    if k in symbols and float(v) > 0)
        # Keep the author's element order when it agrees with the numeric columns.
        original = r['material'].rstrip('.')
        parts = re.findall(term, original)
        canonical = lambda items: sorted((k, Fraction(v or '1')) for k, v in items)
        if re.fullmatch('(?:' + term + ')+', original) and canonical(parts) == canonical(re.findall(term, f)):
            f = ''.join(k + (v if Fraction(v or '1') != 1 else '') for k, v in parts)
        add("uci", f, float(r["critical_temp"]), "", i)

with zipfile.ZipFile(cache / 'lee.zip') as z:
    prefix = 'Supplementary_1/SuperCon_'
    tc = np.load(z.open(prefix + 'critical_temperatures.npy'), allow_pickle=False)
    pressures = np.load(z.open(prefix + 'pressures.npy'), allow_pickle=False)
    # This pinned NPY contains an object array. Read string literals only, never unpickle.
    raw = io.BytesIO(z.read(prefix + 'chemical_compositions.npy'))
    if np.lib.format.read_magic(raw) != (1, 0):
        raise ValueError("Unexpected NPY format")
    shape, _, dtype = np.lib.format.read_array_header_1_0(raw)
    formulas = [s for op, s, _ in pickletools.genops(raw) if op.name == 'BINUNICODE']
    if formulas[:2] != ['O8', '|'] or shape != (len(formulas)-2,) or shape != tc.shape:
        raise ValueError("Unrecognized composition array")
    for i, (f, t, pressure) in enumerate(zip(formulas[2:], tc, pressures, strict=True), 1):
        add("lee", f, int(t), ['ambient pressure', 'applied pressure'][pressure], i)

with (cache / 'nims.csv').open(encoding="utf-8", newline="") as fh:
    for r in csv.DictReader(fh):
        if not (r['doi'] and re.search(r'superconduct|cuprate|pnictide|meissner', r['title'], re.I)):
            counts['nims']['paper'] += 1
            continue
        if r['variables'] or r['doping']:
            counts['nims']['variable'] += 1
            continue
        m = re.fullmatch(r'(\d+(?:\.\d+)?)\s*K', r['criticalTemperature'].strip())
        add("nims", r["formula"], float(m[1]) if m else 0, r['appliedPressure'], r['id'], r['doi'])

keys = sorted(records)
print(len(keys), dict(counts), flush=True)
if '--inspect' in sys.argv:
    sys.exit(0)


def save(key, value):
    raw = json.dumps(value, separators=(',', ':'), ensure_ascii=False, allow_nan=False).encode()
    (output / (key + '.json.gz')).write_bytes(gzip.compress(raw, compresslevel=6, mtime=0))


from importlib.metadata import version
from scipy.stats import rankdata
from pymatgen.core import Composition
from matminer.featurizers.composition import ElementProperty, ElementFraction, Stoichiometry, ValenceOrbital

# The ML preset uses only a priori composition descriptors (no selection based on Tc).
featurizers = [
    ('Stoichiometry', Stoichiometry()),
    ('ValenceOrbital', ValenceOrbital()),
    ('Magpie', ElementProperty.from_preset('magpie', impute_nan=True)),
    ('Deml', ElementProperty.from_preset('deml', impute_nan=True)),
    ('Pymatgen', ElementProperty.from_preset('matminer', impute_nan=True)),
    ('ElementFraction', ElementFraction()),
]
families, names = [], []
for group, featurizer in featurizers:
    labels = featurizer.feature_labels()
    families.extend([group] * len(labels))
    names.extend(labels)
versions = {k: version(k) for k in ['matminer', 'pymatgen', 'numpy', 'scipy']}
print(versions, Counter(families), flush=True)
signature = hashlib.sha256(str((names, versions)).encode()).hexdigest()[:16]
feature_cache = cache / ('features-' + signature + '.json')
previous = json.loads(feature_cache.read_text()) if feature_cache.exists() else {}
matrix = []
for i, key in enumerate(keys):
    tag = str(key)
    if tag not in previous:
        comp = Composition({el: float(x) for el, x in key})
        values = [float(v) for _, f in featurizers for v in f.featurize(comp)]
        previous[tag] = [float('%.10g' % v) if np.isfinite(v) else None for v in values]
    matrix.append(previous[tag])
    if i % 2500 == 0:
        print(i, flush=True)
feature_cache.write_text(json.dumps(previous, separators=(',', ':')))
width = 12
for i in range(0, len(names), width):
    save('supercon-f' + str(i // width), list(zip(*(row[i:i+width] for row in matrix))))


def correlation(a, b):
    x, y = a - a.mean(), b - b.mean()
    scale = math.sqrt(np.sum(x*x) * np.sum(y*y))
    return round(float(np.clip(np.sum(x*y)/scale, -1, 1)), 9) if scale else None


def score(x, y):
    valid = np.isfinite(x)
    a, b = x[valid], y[valid]
    n = len(a)
    if n < 3 or np.ptp(a) == 0 or np.ptp(b) == 0:
        return [None, None, n]
    return [correlation(a, b), correlation(rankdata(a), rankdata(b)), n]


groups = [records[key] for key in keys]
scores = {}
X = np.array(matrix, dtype=float)
for db in ['all', 'paired', *counts, 'ambient']:
    # Count equal Tc values only once per composition, even when databases overlap.
    samples = [(i, median(set(values))) for i, group in enumerate(groups)
               if (values := [r[2] for r in group if db == 'all' or db == r[0]
                              or (db == 'paired' and r[0] in ('lee', 'uci'))
                              or (db == 'ambient' and r[3] == 'ambient pressure')])]
    ids, y = map(np.asarray, zip(*samples))
    scores[db] = [score(X[ids, j], y) for j in range(len(names))]
    best = max(range(len(names)), key=lambda j: abs(scores[db][j][0] or 0))
    print(db, len(ids), y.min(), y.max(), names[best], scores[db][best], flush=True)
    if db == 'paired':
        indices = [j for j, name in enumerate(names)
                   if families[j] in ('Stoichiometry', 'ValenceOrbital')
                   or name.startswith('MagpieData mean ')]
        rows = [[groups[i][0][1], tc, *[matrix[i][j] for j in indices]] for i, tc in samples]
        save('supercon-ml', [['formula', 'Tc_K', *[names[j] for j in indices]], rows])
save('supercon', [dict(names=names, families=families, width=width, versions=versions,
                        groups=groups, counts=counts, scores=scores)])
