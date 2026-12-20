"""Build three layered-material collections from the cited CC BY 4.0 releases.
Usage: python scripts/layered_families.py [directory of cached source files]
Requires numpy and openpyxl. The ZIP readers and periodic images use structure_families.py.
"""
from collections import Counter
from hashlib import md5
from pathlib import Path
from urllib.request import urlopen
import io
import json
import sys
import zipfile

import numpy as np
from openpyxl import load_workbook
from structure_families import Cell, IMAGES, OUTPUT, URL, records

MX_URL = 'https://zenodo.org/records/14858916/files/mxgap_database.xlsx?download=1'
D2_URL = 'https://ndownloader.figshare.com/files/38521268'
METALS = set('Sc Ti V Cr Mn Fe Co Ni Cu Y Zr Nb Mo Tc Ru Rh Pd Ag Hf Ta W Re Os Ir Pt Au'.split())


def fetch(url, filename, checksum):
    raw = ((Path(sys.argv[1]) / filename).read_bytes() if len(sys.argv) > 1
           else urlopen(url, timeout=120).read())
    if md5(raw).hexdigest() != checksum:
        raise ValueError(f'Unexpected data in {filename}')
    return raw


def mxenes(raw, sheet='database_full'):
    # D. Ontiveros et al. MXgap, DOI 10.5281/zenodo.14858916. The La evaluation sheet has unreliable gap columns.
    book = load_workbook(io.BytesIO(raw), data_only=True, read_only=True)
    values = book[sheet].values
    keys = next(values)
    rows = []
    for i, values_row in enumerate(values, 2):
        d = dict(zip(keys, values_row))
        m, x, t, n = d['M_label'], d['X_label'], d['T_label'], d['n']
        if sheet == 'database_La' and t == 'O' and d['name'].endswith('O2H2'):
            # Preserve the formula's H without inferring OH adsorption from a conflicting label.
            t = 'O2H2'
        term = '(' + t + ')' if t in ('OH', 'NH') else t
        suffix = t[0] + '2H2' if t in ('OH', 'NH') else (t if t == 'O2H2' else t + '2')
        assert d['name'] == f'{m}{n+1}{x}{n}{suffix}'
        formula = f'{m}{n+1}{x}' + (str(n) if n > 1 else '') + (term if t == 'O2H2' else term + '2')
        rows.append(dict(formula=formula, original=d['name'], jid=f'{sheet}!{i}',
                         M=m, X=x, T=t, kind=d['stack_label'], hollow=d['hollow_label'], n=n,
                         a=d['a'], width=d['d'], pbe=d['Eg_PBE'], pbe0=d['Eg_PBE0'],
                         mt=(d['dMT1']+d['dMT2'])/2, mx=(d['dMX1']+d['dMX2'])/2))
        if sheet == 'database_La':
            rows[-1].pop('pbe')
            rows[-1].pop('pbe0')
    book.close()
    assert len(rows) == len({(r['formula'], r['kind'], r['hollow']) for r in rows}) == (4356 if sheet == 'database_full' else 396)
    return rows


def basal(cell, count):
    # Find the shortest planar translations even in a centered primitive setting.
    trans = IMAGES @ cell.lattice
    lengths = np.linalg.norm(trans, axis=1)
    idx = np.argsort(lengths)[1:count+1]
    if np.ptp(lengths[idx]) > 0.02:
        return None
    _, singular, plane = np.linalg.svd(trans[idx])
    if singular[2] > 0.02 or singular[1] < 1:
        return None
    return lengths[idx].mean(), plane[2]


def jarvis(d):
    return dict(jid=d['jid'], original=d['formula'], sg=int(d['spg_number']), nat=d['nat'],
                formation=d['formation_energy_peratom'], gap=d['optb88vdw_bandgap'],
                moment=d['magmom_oszicar'])


def rp(d, counts):
    # Conventional I4/mmm Ruddlesden–Popper structure, one formula per primitive cell.
    if len(counts) != 3 or 'O' not in counts or int(d['spg_number']) != 139:
        return
    a, b = sorted(counts.keys() - {'O'}, key=counts.get, reverse=True)
    n = counts[b]
    if n not in (1, 2, 3) or counts[a] != n+1 or counts['O'] != 3*n+1:
        return
    cell = Cell(d['atoms'])
    base = basal(cell, 4)
    if base is None or cell.shell(b, 'O', 6) is None:
        return
    side, axis = base
    period = abs(np.linalg.det(cell.lattice)) / side**2
    # Project all planes onto c. A double AO separates successive perovskite blocks.
    z = (cell.frac @ cell.lattice @ axis) % period
    order = np.argsort(z)
    planes = [i for i in order if cell.elements[i] != 'O']
    labels = ''.join('A' if cell.elements[i] == a else 'B' for i in planes)
    if ('AA' + 'BA'*(n-1) + 'B') not in labels*2:
        return
    oxygens = z[cell.elements == 'O']
    dz = abs((oxygens[:, None] - z[planes] + period/2) % period - period/2)
    if list(np.bincount(dz.argmin(axis=1), minlength=len(planes))) != [1 if e == 'A' else 2 for e in labels]:
        return
    in_plane, apical = [], []
    for r, v in cell.neighbors(b, 'O'):
        planar = abs(v[:6] @ axis) < 0.15
        if sum(planar) != 4:
            return
        in_plane.extend(r[:6][planar])
        apical.extend(r[:6][~planar])
    formula = a + str(n+1) + b + (str(n) if n > 1 else '') + 'O' + str(3*n+1)
    return dict(**jarvis(d), formula=formula, A=a, B=b, kind=f'n={n}', a=side,
                c=period*2, ratio=period*2/side, equator=np.mean(in_plane),
                apex=np.mean(apical), distortion=np.mean(apical)/np.mean(in_plane),
                density=d['density'])


def tmd(d, counts, single):
    if len(counts) != 2:
        return
    m, x = sorted(counts, key=counts.get)
    if m not in METALS or x not in ('S', 'Se', 'Te') or counts[x] != 2*counts[m]:
        return
    sg = int(d['spg_number'])
    kind = ({187: '1H', 164: '1T'} if single else {164: '1T', 194: '2H', 160: '3R'}).get(sg)
    if not kind or counts[m] != (2 if kind == '2H' else 1):
        return
    cell = Cell(d['atoms'])
    base = basal(cell, 6)
    mx = cell.shell(m, x, 6, paired=kind == '1T')
    if base is None or mx is None:
        return
    side, axis = base
    heights = []
    for _, v in cell.neighbors(m, x):
        z = np.sort(v[:6] @ axis)
        if z[2] >= 0 or z[3] <= 0 or max(np.ptp(z[:3]), np.ptp(z[3:])) > 0.05:
            return
        heights.append(z[3:].mean() - z[:3].mean())
    width = np.mean(heights)
    row = dict(**jarvis(d), formula=m+x+'2', M=m, X=x, kind=kind,
               a=side, mx=mx, width=width, exfoliation=d['exfoliation_energy'])
    if not single:
        spacing = abs(np.linalg.det(cell.lattice)) / (side**2*np.sqrt(3)/2) / counts[m]
        if d['dimensionality'] != '2D-bulk' or not width < spacing < 9:
            return
        row.update(spacing=spacing, separation=spacing-width)
    return row


def extract(entries, single=False):
    result, oxides = [], []
    for d in entries:
        if d['typ'] != ('SingleLayer' if single else 'bulk') or d['func'] != 'OptB88vdW':
            continue
        if str(d['spg_number']) not in ('139', '160', '164', '187', '194'):
            continue
        counts = Counter(d['atoms']['elements'])
        if sum(counts.values()) != d['nat']:
            continue
        if not single and (row := rp(d, counts)):
            oxides.append(row)
        if row := tmd(d, counts, single):
            result.append(row)
    return result, oxides


def save(name, rows):
    print(name, len(rows), len({r['formula'] for r in rows}), Counter(r['kind'] for r in rows))
    assert rows and len({r['jid'] for r in rows}) == len(rows)
    def clean(v):
        if v == 'na':
            return None
        return round(float(v), 6) if isinstance(v, (float, np.floating)) else v
    # Store column names once for the 4,356 MXgap rows. Retain the source row IDs.
    def encode(v):
        return json.dumps(v, allow_nan=False, separators=(',', ':'))
    if name in ('mxene', 'mxene-la'):
        columns = list(rows[0])
        lines = [encode([clean(r[k]) for k in columns]) for r in rows]
        body = '{"columns":' + encode(columns) + ',"rows":[\n' + ',\n'.join(lines) + '\n]}'
    else:
        lines = [encode({k: clean(v) for k, v in r.items()}) for r in rows]
        body = '[\n' + ',\n'.join(lines) + '\n]'
    (OUTPUT / (name + '.json')).write_text(body + '\n', encoding='utf8', newline='\n')


if __name__ == '__main__':
    bulk = fetch(URL, 'jdft_3d-9-24-2025.json.zip', 'c3179161ef0d029cf1fa70da463aac6e')
    three, oxides = extract(records(bulk))
    two = fetch(D2_URL, 'd2-12-12-2022.json.zip', 'd0ef2601c2d0459e2f2190a53e672c15')
    with zipfile.ZipFile(io.BytesIO(two)) as archive:
        mono, _ = extract(json.loads(archive.read('d2-12-12-2022.json')), True)
    mx = fetch(MX_URL, 'mxgap_database.xlsx', 'd2e21af3c5bf8dac40ededa9d1f3ed6c')
    save('mxene', mxenes(mx))
    save('mxene-la', mxenes(mx, 'database_La'))
    save('tmd', mono)
    save('tmd-bulk', three)
    save('ruddlesden-popper', oxides)
