"""再配布可能な版の取得と標準化。全件の検証完了後に保存する。"""
import csv
import gzip
import hashlib
import io
import json
import math
import re
import sys
import zipfile
from pathlib import Path
from urllib.request import urlopen

DIR = Path(__file__).resolve().parents[1] / "data"
FILES = {
    "24909113.zip": ("zenodo", "24909113", "14159680bd27f8036f0f498b3b62f8ae2191cabf0e1052fd7861341621aad781"),
    "8292861.zip": ("zenodo", "8292861", "95c457de0ad4e28a1055772678cfcbbd5791d03efa7c18f73e80966a3004758a"),
    "glass.csv": ("figshare", "13314431", "4d34cd93d2d27c37ae1a2d925f4bcd8a6d1aec293e555cfb9fb68b3e1443bc54"),
    "53461571.dat": ("figshare", "53461571", "7fab1da797f50de9503f649b13dc25a668fcc2468d5d65230e230041bebf373f"),
    "46833565.dat": ("figshare", "46833565", "a6f90bf314a5db9b23da13677999beff80d85ced18bb18b227fcc6ff45e0c7d3"),
}


def fetch(name):
    provider, key, sha = FILES[name]
    if "--offline" in sys.argv:
        data = (Path(sys.argv[sys.argv.index("--offline") + 1]) / name).read_bytes()
    else:
        if provider == "zenodo":
            with urlopen("https://zenodo.org/api/records/" + key, timeout=60) as r:
                doc = json.load(r)
            if doc["metadata"]["license"]["id"] != "cc-by-4.0":
                raise ValueError("license")
            url = next(f["links"]["self"] for f in doc["files"] if f["key"].endswith(".zip"))
            if not url.startswith("https://zenodo.org/api/records/" + key + "/files/"):
                raise ValueError("unexpected data URL")
        else:
            url = "https://ndownloader.figshare.com/files/" + key
        with urlopen(url, timeout=180) as r:
            data = r.read(25_000_000)
    if hashlib.sha256(data).hexdigest() != sha:
        raise ValueError("SHA-256 mismatch: " + name)
    return data


def diagrams():
    result = []
    with zipfile.ZipFile(io.BytesIO(fetch("24909113.zip"))) as archive:
        for name in sorted(archive.namelist()):
            if "/sgte/" not in name or not name.endswith(".json"):
                continue
            d = json.loads(archive.read(name))
            if d["status"] != "ok" or not d.get("regions"):
                continue
            assert d["x_component"] == d["elements"][1].upper()
            assert d["original_source"]["citation"]
            for region in d["regions"]:
                for line in region:
                    assert len(line["x"]) == len(line["T"]) and all(0 <= x <= 1 for x in line["x"])
            result.append({k:d[k] for k in ("tdb","elements","sha256","T_range","regions","invariants","original_source")})
    assert len(result) == 2717 and len({tuple(r["elements"]) for r in result}) == 1233
    return result


def glass():
    result = []
    for i, (formula, phase, method) in enumerate(list(csv.reader(fetch("glass.csv").decode().splitlines()))[1:],1):
        parts = re.findall(r"([A-Z][a-z]?)([0-9.]+)", formula)
        status = "ok"
        x = [float(n) for _,n in parts]
        symbols = [k for k,_ in parts]
        if len(set(symbols)) != 3 or abs(sum(x)-100)>1e-6:
            status = "check_composition"
        result.append([i,formula,phase,method,status,"-".join(symbols),x])
    assert len(result)==7191
    return result


def composites():
    old = list(csv.reader(fetch("46833565.dat").decode().splitlines()))[1:]
    new = list(csv.reader(fetch("53461571.dat").decode().splitlines()))[1:]
    result = []
    for i,r in enumerate(new,1):
        # v2 の番号と v1 の熱処理名の対応を密度以外の同一列から全行照合。
        atmosphere = {"1":"Air","2":"Nitrogen","":"No annealing"}[r[4]]
        labels = {s[4] for s in old if s[:4]==r[:4] and s[6:]==r[6:]}
        assert labels == {atmosphere}
        result.append([i,*map(int,r[:4]),atmosphere,*map(float,r[5:])])
    assert len(result)==274
    return result


def ribbons():
    result = []
    with zipfile.ZipFile(io.BytesIO(fetch("8292861.zip"))) as z:
        for name in sorted(z.namelist()):
            if name.startswith("__MACOSX/"):
                continue
            filename = name.split("/")[-1]
            amp = re.fullmatch(r"Jp_([0-9]+)mT[.]txt",filename,re.I)
            if not amp and filename.lower() != "analyzer_hf.txt":
                continue
            sample = next(k for k in ("13.65","25","12.90","20.3") if k+"um/" in name)
            kind = "Co67" if "Co67" in name else "FINEMET"
            level = (0.5 if amp[1]=="05" else float(amp[1])) if amp else None
            for line,raw in enumerate(z.read(name).decode("latin1").splitlines(),1):
                cols = raw.strip().split("\t")
                if not cols[0] or cols[0] in ("--","A","freq"):
                    continue
                if len(cols)<3:
                    continue
                vals=[None if field.strip() in ("","--") else float(field) for field in cols[:4]]
                if vals[1] is None and vals[2] is None:
                    continue
                result.append([kind,float(sample),level,*vals[:3],vals[3] if len(vals)>3 else None,filename,line])
    return result


if __name__=="__main__":
    datasets = {"glass":glass(), "composites":composites(), "ribbons":ribbons(), "diagrams":diagrams()}
    for key,rows in datasets.items():
        data=json.dumps(rows,separators=(",",":"),ensure_ascii=False,allow_nan=False).encode()
        if key=="diagrams":
            stream=io.BytesIO()
            with gzip.GzipFile(fileobj=stream,mode="wb",mtime=0,compresslevel=6) as gz:
                gz.write(data)
            data=stream.getvalue()
        path=DIR/(key+(".json.gz" if key=="diagrams" else ".json"))
        if "--check" in sys.argv:
            if (gzip.decompress if key=="diagrams" else bytes)(path.read_bytes()) != (gzip.decompress if key=="diagrams" else bytes)(data):
                raise ValueError(key)
        else:
            path.write_bytes(data)
        print(key,len(rows),len(data))
