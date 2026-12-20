"""Extract bulk structural candidates from K. Choudhary, JARVIS-DFT 3D.
DOI 10.6084/m9.figshare.6815699.v11 (CC BY 4.0). Requires NumPy.
Run python scripts/structure_families.py [path/to/jdft_3d-9-24-2025.json.zip].
"""
from collections import Counter
from hashlib import md5
from itertools import product, permutations
from pathlib import Path
from urllib.request import urlopen
import io
import json
import sys
import zipfile

import numpy as np

URL = 'https://ndownloader.figshare.com/files/64391379'
OUTPUT = Path(__file__).resolve().parents[1] / '.vitepress/theme'
IMAGES = np.array(list(product(range(-2, 3), repeat=3)))
METALS = set('Sc Ti V Cr Mn Y Zr Nb Mo Hf Ta W'.split())


def records(raw):
    """Stream the top-level JSON array, including records spanning chunk boundaries."""
    if md5(raw).hexdigest() != 'c3179161ef0d029cf1fa70da463aac6e':
        raise ValueError('Unexpected JARVIS archive')
    decoder = json.JSONDecoder()
    with zipfile.ZipFile(io.BytesIO(raw)) as archive, io.TextIOWrapper(
        archive.open('jdft_3d-9-24-2025.json'), encoding='utf8'
    ) as stream:
        buf = ''
        while chunk := stream.read(1024 * 1024):
            buf += chunk
            pos = 0
            while pos < len(buf):
                if buf[pos] in '[, \t\n\r':
                    pos += 1
                    continue
                try:
                    row, end = decoder.raw_decode(buf, pos)
                except json.JSONDecodeError:
                    break
                yield row
                pos = end
            buf = buf[pos:]
        if buf.strip() != ']':
            raise ValueError('Incomplete JARVIS record')


class Cell:
    def __init__(self, atoms):
        self.lattice = np.array(atoms['lattice_mat'])
        coords = np.array(atoms['coords'])
        if atoms['cartesian']:
            coords = coords @ np.linalg.inv(self.lattice)
        self.frac = coords % 1
        self.elements = np.array(atoms['elements'])

    def neighbors(self, center, target):
        for origin in self.frac[self.elements == center]:
            delta = self.frac[self.elements == target, None, :] - origin + IMAGES
            vec = delta.reshape(-1, 3) @ self.lattice
            radii = np.linalg.norm(vec, axis=1)
            order = np.argsort(radii)
            yield radii[order], vec[order]

    def shell(self, center, target, size, paired=True):
        # For the linear and octahedral sites require opposite bond directions.
        means = []
        for r, v in self.neighbors(center, target):
            if r[size] <= r[size-1] * (1.2 if size == 2 else 1.1):
                return None
            unit = v[:size] / r[:size, None]
            opposite = np.min(unit @ unit.T, axis=1) < np.cos(np.radians(170))
            if (paired and not opposite.all()) or (not paired and opposite.any()):
                return None
            means.append(r[:size].mean())
        return np.mean(means)

    def hexagonal(self, a_site, layers, sequence):
        # The source may use a rhombohedral primitive cell or permuted axes.
        distances, vectors = next(self.neighbors(a_site, a_site))
        basal = distances[1:7]  # exclude the origin
        if np.ptp(basal) > 0.01:
            raise ValueError('Expected six equivalent in-plane A neighbors')
        a = basal.mean()
        volume = abs(np.linalg.det(self.lattice)) * layers / sum(self.elements == a_site)
        c = volume / (np.sqrt(3) * a**2 / 2)
        # Check the atomic-plane sequence over the actual cell, even for 3R primitives.
        normal = np.linalg.svd(vectors[1:7])[2][-1]
        height = self.frac @ self.lattice @ normal
        offset = height[self.elements == a_site][0]
        order = np.argsort(((height - offset) / c + 0.001) % 1)
        if self.elements[order].tolist() != sequence * int(sum(self.elements == a_site)):
            raise ValueError('Unexpected layer sequence')
        return dict(a=a, c=c, ratio=c/a)


def identify(d):
    group = int(d['spg_number'])
    atoms = d['atoms']
    counts = Counter(atoms['elements'])
    if len(counts) != 3 or d['nat'] != len(atoms['elements']):
        return
    if counts['O'] * 2 == d['nat'] and min(counts.values()) * 4 == d['nat']:
        for a, b in permutations(sorted(counts.keys() - {'O'})):
            if a not in ('Ag', 'Au', 'Cu', 'Pd', 'Pt'):
                continue
            cell = Cell(atoms)
            ao = cell.shell(a, 'O', 2)
            bo = cell.shell(b, 'O', 6)
            if ao and bo:
                kind = '3R' if group == 166 else '2H'
                return 'delafossite', dict(formula=a+b+'O2', kind=kind, A=a, B=b,
                                           ao=ao, bo=bo, **cell.hexagonal(a, int(kind[0]), [a, 'O', b, 'O']))
    if group != 194 or len(counts.keys() & {'C', 'N'}) != 1:
        return
    x = 'C' if 'C' in counts else 'N'
    m, a = sorted(counts.keys() - {x}, key=counts.get, reverse=True)
    n, remainder = divmod(counts[x], counts[a])
    if m not in METALS or remainder or n not in (1, 2, 3) or counts[m] != (n+1)*counts[a]:
        return
    cell = Cell(atoms)
    mx = cell.shell(x, m, 6)
    ma = cell.shell(a, m, 6, paired=False)
    if mx and ma:
        formula = f'{m}{n+1}{a}{x}' + (str(n) if n > 1 else '')
        return 'max-phase', dict(formula=formula, kind=f'{n+1}1{n}', M=m, A=a, X=x,
                                 mx=mx, ma=ma, **cell.hexagonal(a, 2, [a, m] + [x, m] * n))


def elastic_check(d):
    # Some source entries have a nonsymmetric array in the elastic_tensor field.
    k, g = d['bulk_modulus_kv'], d['shear_modulus_gv']
    if 'na' in (k, g):
        return 'missing'
    t = np.asarray(d['elastic_tensor'])
    if t.shape != (6, 6) or not np.isfinite(t).all():
        return 'invalid'
    if np.max(np.abs(t - t.T)) > 0.2:
        return 'asymmetric'
    t = (t + t.T) / 2
    if np.linalg.eigvalsh(t).min() <= 0:
        return 'nonpositive'
    normal = t[:3, :3]
    kv = normal.sum() / 9
    gv = (1.5 * normal.trace() - normal.sum() / 2 + 3 * t[3:, 3:].trace()) / 15
    if max(abs(k - kv), abs(g - gv)) > 0.15:
        return 'inconsistent'
    return 'ok'


def extract(raw):
    groups = {'delafossite': [], 'max-phase': []}
    for count, d in enumerate(records(raw), 1):
        if str(d['spg_number']) not in ('166', '194') or d['typ'] != 'bulk':
            continue
        result = identify(d)
        if not result:
            continue
        name, row = result
        assert d['func'] == 'OptB88vdW'
        row = {k: round(float(v), 6) if isinstance(v, np.floating) else v for k, v in row.items()}
        row.update(jid=d['jid'], original=d['formula'], sg=int(d['spg_number']),
                   nat=d['nat'], formation=d['formation_energy_peratom'], density=d['density'],
                   moment=d['magmom_oszicar'], bulk=d['bulk_modulus_kv'], shear=d['shear_modulus_gv'])
        row['elastic'] = elastic_check(d)
        if row['elastic'] != 'ok':
            row.update(bulk=None, shear=None)
        if name == 'delafossite':
            row.update(gap=d['optb88vdw_bandgap'], mbj=d['mbj_bandgap'])
        else:
            assert d['optb88vdw_bandgap'] == 0
        groups[name].append({k: None if v == 'na' else v for k, v in row.items()})
    assert count == 93902
    for name, rows in groups.items():
        rows.sort(key=lambda r: (r['formula'], r['kind'], r['jid']))
        print(name, len(rows), len({r['formula'] for r in rows}), Counter(r['kind'] for r in rows))
        print(Counter(r['elastic'] for r in rows))
        print(Counter(k for r in rows for k, v in r.items() if v is None))
        body = ',\n'.join(json.dumps(r, allow_nan=False, separators=(',', ':')) for r in rows)
        (OUTPUT / (name + '.json')).write_text('[\n' + body + '\n]\n', encoding='utf8', newline='\n')


if __name__ == '__main__':
    extract(Path(sys.argv[1]).read_bytes() if len(sys.argv) > 1 else urlopen(URL, timeout=120).read())
