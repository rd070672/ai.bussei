"""Extract scalar fields from the four pinned Figshare releases. Python 3.10+."""
import argparse
import gzip
import hashlib
import json
import math
from pathlib import Path
from urllib.request import urlopen

DEST = Path(__file__).resolve().parents[1] / 'data'
# Figshare file ID, SHA-256, source row count, exported fields
SOURCES = {
    'heusler': (13354670, '0ae0b837201979afb6004451c8a79b30c0045f0daf4ec11355c3db5953ff9520', 1153, {
        'formula': 'formula', 'family': 'heusler type', 'structure': 'struct type',
        'Nv': 'num_electron', 'moment_muB': 'mu_b', 'polarization_pct': 'pol fermi',
        'formation_eV_atom': 'e_form', 'Ms_emu_cm3': 'mu_b saturation'}),
    'steel': (13354691, 'e36501d7057cd833223bb8ed9948668b5ac90fd585d29a749f45af51c1d7f6ad', 312, {
        'formula': 'formula', 'yield_MPa': 'yield strength', 'UTS_MPa': 'tensile strength',
        'elongation_pct': 'elongation', **{x+'_wt_pct': x.lower() for x in 'C Mn Si Cr Ni Mo V N Nb Co W Al Ti'.split()}}),
    'thermoelectric': (28333845, '7d0c9c74fd52995b876bd251a7732b5498314702441fa463197fb492be68ecc0', 1093, {
        'formula': 'composition', 'T_K': 'T [K]', 'zT': 'zT', 'S_uV_K': 'S [muV/K]',
        'PF_W_mK2': 'PF [W/mK^2]', 'k_W_mK': 'kappa [W/mK]', 'sigma_S_cm': 'sigma [S/cm]',
        'rho_ohm_cm': 'rho (ohm.cm)', 'sample': 'crystallinity', 'method': 'synthesis', 'reference': 'src'}),
    'dielectric': (13213475, '8eb24812148732786cd7c657eccfc6b5ee66533429c2cfbcc4f0059c0295e8b6', 1056, {
        'formula': 'formula', 'material_id': 'material_id', 'space_group': 'space_group',
        'gap_eV': 'band_gap', 'epsilon_static': 'poly_total', 'epsilon_electronic': 'poly_electronic',
        'n': 'n'}),
}


def extract(name, folder):
    file_id, digest, count, fields = SOURCES[name]
    if folder:
        raw = (folder / f'{file_id}.gz').read_bytes()
    else:
        with urlopen(f'https://ndownloader.figshare.com/files/{file_id}', timeout=90) as response:
            raw = response.read()
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError(f'配布ファイルの変更を確認してください {name}')
    table = json.loads(gzip.decompress(raw))
    if len(table['data']) != count:
        raise ValueError(name)
    keys = {key: table['columns'].index(col) for key, col in fields.items()}
    rows = []
    for i, cells in enumerate(table['data'], 1):
        row = {'row': i}
        for key, index in keys.items():
            value = cells[index]
            row[key] = None if isinstance(value, float) and not math.isfinite(value) else value
        if name == 'heusler' and row['structure'] == 'triclinic':
            # Values in this subset have shifted columns. Do not interpret as magnetic data.
            continue
        if name == 'dielectric':
            row['epsilon_ionic'] = round(row['epsilon_static'] - row['epsilon_electronic'], 8)
        if name == 'steel':
            row['yield_ratio'] = row['yield_MPa'] / row['UTS_MPa']
        rows.append(json.dumps(row, ensure_ascii=False, allow_nan=False, separators=(',', ':')))
    print(name, len(rows), '/', count)
    return ('[\n' + ',\n'.join(rows) + '\n]\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--folder', type=Path, help='配布ファイルを番号.gzで保存した場所')
    args = parser.parse_args()
    output = {DEST / f'{key}.json': extract(key, args.folder) for key in SOURCES}
    for dest, blob in output.items():
        if args.check:
            if dest.read_bytes() != blob:
                raise ValueError(f'保存済みデータと一致しません {dest}')
        else:
            dest.write_bytes(blob)
