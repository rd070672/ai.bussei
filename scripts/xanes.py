"""Rebuild the additional XANES references with NumPy. Run from the project root.

python scripts/xanes.py CACHE [--fetch]
The original 35 Fe/Mn scans remain under atlas.py for reproducible benchmarks.
"""
import argparse
import gzip
import hashlib
import io
import json
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen
from zipfile import ZipFile

import numpy as np

# Lower limits in eV, chosen to include the pre-edge of every selected sample.
START = dict(Ti=4940, V=5440, Cr=5965, Co=7685, Ni=8305, Cu=8955, Zn=9635,
             Zr=17970, Nb=18960, Mo=19975, Cd=26685, Sn=29170,
             Ce=5700, W=10180, Pt=11540, Au=11895)
L3 = {'Ce', 'W', 'Pt', 'Au'}
LISA = 'https://zenodo.org/api/records/10778098/files/Puri-a/XAS_database-v1.0.2.zip/content'


def spectrum(content, start):
    x, y = np.loadtxt(io.BytesIO(content), usecols=(0, 1), unpack=True)
    grid = start + np.arange(161) * 0.5
    if (not np.isfinite([x, y]).all() or np.any(np.diff(x) <= 0)
            or x[0] > grid[0] or x[-1] < grid[-1]):
        raise ValueError('Invalid scan or insufficient energy coverage')
    raw = np.interp(grid, x, y)
    lo, hi = raw[:10].mean(), raw[-10:].mean()
    if hi <= lo:
        raise ValueError('Nonpositive step')
    return ((raw - lo) / (hi - lo)).round(6).tolist(), raw.tolist()


def records(cache, fetch):
    def read(path, url):
        path = cache / path
        if fetch and not path.exists():
            with urlopen(url, timeout=90) as response:
                body = response.read()
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(body)
        return path.read_bytes()

    groups = {el: [] for el in START}
    for item in json.loads(Path('data/xanes-sources.json').read_text('utf8')):
        el, name, file, doi, key, sha, record = item
        if key == 'xanesMdr':
            body = read('mdr/' + doi.split('.')[-1] + '.zip',
                        'https://mdr.nims.go.jp/datasets/' + record + '.zip')
            with ZipFile(io.BytesIO(body)) as archive:
                content = archive.read(file)
        elif key == 'xanesLisa':
            with ZipFile(io.BytesIO(read('lisa-zen.zip', LISA))) as archive:
                content = archive.read(next(f for f in archive.namelist() if f.endswith('/' + file)))
                if b'Column.2: mutrans' not in content:
                    raise ValueError(file)
        elif key == 'xanesCd':
            content = read(f'cd-{record}.txt', 'https://zenodo.org/records/4643558/files/'
                           + quote(file) + '?download=1')
        else:
            raise ValueError(key)
        if hashlib.sha256(content).hexdigest() != sha:
            raise ValueError('Unexpected contents of ' + file)
        norm, raw = spectrum(content, START[el])
        groups[el].append([el, name, file, START[el], norm, raw, None, None,
                           doi, 'L3' if el in L3 else 'K', key])

    for el, rows in groups.items():
        if len({row[1] for row in rows}) < 3:
            raise ValueError('Need at least three references for ' + el)
        x = np.array([row[4] for row in rows])
        _, _, vt = np.linalg.svd(x - x.mean(0), full_matrices=False)
        loadings = vt[:2]
        # Fix the otherwise arbitrary signs for reproducible plots.
        loadings *= np.sign(loadings[range(2), abs(loadings).argmax(1)])[:, None]
        scores = (x - x.mean(0)) @ loadings.T
        for row, score in zip(rows, scores):
            row[6:8] = score.round(6).tolist()
            yield row


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('cache', type=Path)
    parser.add_argument('--fetch', action='store_true')
    args = parser.parse_args()
    data = list(records(args.cache, args.fetch))
    body = json.dumps(data, allow_nan=False, separators=(',', ':')).encode()
    Path('data/lab/xanes-extra.json.gz').write_bytes(gzip.compress(body, mtime=0))
    print('Additional XANES spectra:', len(data))
