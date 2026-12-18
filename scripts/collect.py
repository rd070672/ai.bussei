"""de Jong et al. の弾性データから公開用のスカラー量を抽出する。Python 3.10+。"""
import argparse
import gzip
import hashlib
import json
import math
import re
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
URL = "https://ndownloader.figshare.com/files/13220603"
SHA256 = "8c3b342f75da7e7baa1b769b59554485fd647f4cb1da9318d0d1ba3b3b838183"
OUTPUT = ROOT / "data" / "elastic-2015.json"
FIELDS = ("material_id", "formula", "space_group", "nsites", "volume",
          "K_VRH", "G_VRH", "poisson_ratio", "elastic_anisotropy",
          "K_Voigt", "K_Reuss", "G_Voigt", "G_Reuss")


def extract(raw):
    if hashlib.sha256(raw).hexdigest() != SHA256:
        raise ValueError("原データの SHA-256 が異なります。出典と版を確認してください。")
    data = json.loads(gzip.decompress(raw))
    positions = [data["columns"].index(key) for key in FIELDS]
    rows = []
    for record in data["data"]:
        row = [record[n] for n in positions]
        if not re.fullmatch(r"mp-\d+", row[0]) or not re.fullmatch(r"[A-Z][A-Za-z0-9()]*", row[1]):
            raise ValueError(f"ID または組成式を確認してください {row[:2]}")
        if not all(math.isfinite(x) for x in row[2:]):
            raise ValueError(f"欠損値 {row[0]}")
        rows.append(row)
    if len(rows) != 1181 or len(set(row[0] for row in rows)) != len(rows):
        raise ValueError("データ件数または ID の重複を確認してください。")
    rows.sort(key=lambda row: int(row[0][3:]))
    return ('{"source":"10.5061/dryad.h505v","version":"10.6084/m9.figshare.7108787.v2",\n'
            + '"columns":' + json.dumps(FIELDS) + ',\n"rows":[\n'
            + ",\n".join(json.dumps(row, separators=(",", ":")) for row in rows) + "\n]}\n").encode()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--file", type=Path, help="手元の elastic_tensor_2015.json.gz")
    parser.add_argument("--check", action="store_true", help="保存済みファイルとの一致のみ検査")
    args = parser.parse_args()
    if args.file:
        buf = args.file.read_bytes()
    else:
        with urlopen(URL, timeout=60) as response:
            buf = response.read(2_000_000)
    out = extract(buf)
    if args.check:
        if OUTPUT.read_bytes() != out:
            raise ValueError("収録値が取得結果と一致しません。")
    else:
        OUTPUT.parent.mkdir(exist_ok=True)
        tmp = OUTPUT.with_suffix(".tmp")
        tmp.write_bytes(out)
        tmp.replace(OUTPUT)
    print(f"1,181 records, SHA-256 {hashlib.sha256(out).hexdigest()}")


if __name__ == "__main__":
    main()
