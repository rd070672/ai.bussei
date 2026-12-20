"""Regenerate the additional property rows and optionally Tools' bulk crystal library.
Run from ai-bussei after layered.py, mc2d.py, structure_families.py, layered_families.py.
python scripts/extend_properties.py CACHE [--tools ../tools-bussei]
"""
import argparse
from collections import Counter, defaultdict
from functools import lru_cache
import gzip
import hashlib
import io
import json
import math
from pathlib import Path
import re
import zipfile

import numpy as np
from structure_families import Cell, OUTPUT, records

LAB = Path('data/lab')


def table(name):
    with gzip.open(LAB / f'prop-{name}.json.gz') as fh:
        return json.load(fh)


def read(name):
    return json.loads((OUTPUT / (name + '.json')).read_bytes())


elements = table('elements')['elements']


@lru_cache(None)
def composition(formula):
    # The only parenthesized groups in these releases are OH and NH.
    text = re.sub(r'\(([ON])H\)(\d+)', r'\g<1>\2H\2', formula)
    parts = re.findall(r'([A-Z][a-z]?)(\d*)', text)
    if not parts or ''.join(e+n for e, n in parts) != text:
        raise ValueError(formula)
    counts = Counter()
    for el, n in parts:
        if el not in elements:
            raise ValueError(el)
        counts[el] += int(n or 1)
    factor = math.gcd(*counts.values())
    return ''.join(el + (str(n//factor) if n != factor else '') for el, n in sorted(counts.items()))


def structure_row(d, family, row):
    cell = Cell(d['atoms'])
    base, frac = cell.lattice, cell.frac
    if np.linalg.det(base) < 0:
        base, frac = base[[1, 0, 2]], frac[:, [1, 0, 2]]
    sites = [[s, *v] for s, v in zip(cell.elements, frac.round(9))]
    return [row['formula'], family, row['kind'], d['jid'], row['sg'], base.round(9).tolist(), sites]


def build(cache, tools):
    extra = defaultdict(list)
    seen = defaultdict(set)
    ids = defaultdict(set)
    for key in ['moment', 'gap']:
        for r in table(key):
            if r[2] in ('jm', 'jg', 'mb'):
                ids[r[2]].add(r[3])
                seen[r[2]].add(r[7][0])

    def add(key, formula, val, source, uid, structure, method, details=None):
        if isinstance(val, (int, float)) and math.isfinite(val):
            extra[key].append([formula, val, source, uid, structure, method, composition(formula), details])

    for uid, formula, sg, _, _, _, gap, *_ in read('mc2d'):
        add('gap', formula, gap, 'mc2', uid, f'SG {sg}', '単層 PBE')
    packed = read('mxene')
    for values in packed['rows']:
        r = dict(zip(packed['columns'], values))
        for key in ('pbe', 'pbe0'):
            add('gap', r['formula'], r[key], 'mx'+key, r['jid'], r['kind']+' / '+r['hollow'],
                'MXene '+key.upper(), [r['T'], r['n']])

    raw = (cache / 'd2-12-12-2022.json.zip').read_bytes()
    if hashlib.md5(raw).hexdigest() != 'd0ef2601c2d0459e2f2190a53e672c15':
        raise ValueError('Incorrect JARVIS 2D archive')
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        mono = json.loads(archive.read('d2-12-12-2022.json'))
    bulk = records((cache / 'jdft_3d-9-24-2025.json.zip').read_bytes())
    lookup = {r['jid']: (key, r) for key in ('delafossite', 'max-phase', 'tmd-bulk', 'ruddlesden-popper')
              for r in read(key)}
    structures = []
    for single, entries in [(True, mono), (False, bulk)]:
        for d in entries:
            uid = d['jid']
            if not single and uid in lookup:
                structures.append(structure_row(d, *lookup[uid]))
            atoms = d['atoms']
            valid_cell = d['nat'] == len(atoms['elements'])
            if not single and not valid_cell:
                continue
            sig = hashlib.sha256(json.dumps(atoms, sort_keys=True).encode()).hexdigest()[:20]
            for k, base, method in [('optb88vdw_bandgap','jg','optB88-vdW'),
                                    ('mbj_bandgap','mb','TB-mBJ'), ('hse_gap','hs','HSE'),
                                    ('magmom_oszicar','jm','optB88-vdW')]:
                value = d.get(k)
                if not isinstance(value, (int, float)):
                    continue
                version = base + ('2d' if single else '25')
                if not single and (uid in ids[base] or sig in seen[base]):
                    continue
                if not single:
                    seen[base].add(sig)
                if base == 'jm':
                    if not valid_cell:
                        continue
                    value = abs(value) / d['nat']
                add('moment' if base == 'jm' else 'gap', d['formula'], value, version, uid,
                    'SG '+str(d['spg_number']), ('単層 ' if single else 'バルク ')+method, [sig])

    assert len(structures) == len(lookup) == 423
    for key, rows in extra.items():
        print(key, len(rows), Counter(r[2] for r in rows))
    content = json.dumps(extra, ensure_ascii=False, allow_nan=False, separators=(',', ':')).encode()
    Path('data/property-additions.json.gz').write_bytes(gzip.compress(content, mtime=0))
    if tools:
        path = tools / 'src/public/tools/crystal/jarvis.json'
        lines = [json.dumps(row, allow_nan=False, separators=(',', ':')) for row in sorted(structures)]
        path.write_text('[\n'+',\n'.join(lines)+'\n]\n', encoding='utf8', newline='\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--tools', type=Path)
    args = parser.parse_args()
    build(args.cache, args.tools)
