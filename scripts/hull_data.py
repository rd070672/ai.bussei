"""Extract binary stoichiometries from JARVIS v11 or MP 2018, Figshare files 64391379 / 13309253."""
import collections
import gzip
import re
import hashlib
import json
import math
from pathlib import Path
import sys
import zipfile

def extract(path):
    groups = collections.defaultdict(list)
    with zipfile.ZipFile(path) as z:
        with z.open("jdft_3d-9-24-2025.json") as stream:
            for record in json.load(stream):
                counts = collections.Counter(record["atoms"]["elements"])
                energy = record["formation_energy_peratom"]
                if (len(counts) != 2 or record["func"] != "OptB88vdW" or
                        not isinstance(energy, (int, float)) or not math.isfinite(energy)):
                    continue
                a, b = sorted(counts)
                groups[a+"-"+b].append([counts[b]/sum(counts.values()), energy, record["formula"],
                                       record["jid"], record["spg_symbol"]])
    return dict(sorted(groups.items()))

def materials_project(path):
    groups = collections.defaultdict(list)
    with gzip.open(path, "rt", encoding="utf8") as stream:
        table = json.load(stream)
    assert table["columns"][:2] == ["mpid", "formula"] and table["columns"][-1] == "e_form"
    for mid, formula, *rest in table["data"]:
        if not isinstance(formula, str) or not re.fullmatch(r"(?:[A-Z][a-z]?\d*)+", formula):
            continue
        counts = collections.Counter()
        for symbol, n in re.findall(r"([A-Z][a-z]?)(\d*)", formula):
            counts[symbol] += int(n or 1)
        energy = rest[-1]
        if len(counts) == 2 and isinstance(energy, (float, int)) and math.isfinite(energy):
            a, b = sorted(counts)
            groups[a+"-"+b].append([counts[b]/sum(counts.values()), energy, formula, mid, ""])
    return dict(sorted(groups.items()))


if __name__ == "__main__":
    sources = {
        "f9e0a3309f0000d5de1ec9e49c93963109ea45e63f451103f8f6595d2eabf7f5": ("jarvis", extract),
        "48481abc390e0772defbbfa68d7db3b9bdef2519d407b82a581f2298f7df080f": ("mp2018", materials_project),
    }
    source = Path(sys.argv[1])
    name, parse = sources[hashlib.sha256(source.read_bytes()).hexdigest()]
    data = parse(source)
    print(len(data), "systems,", sum(map(len, data.values())), "records")
    dest = Path(__file__).resolve().parents[1]/"src/public/thermo"/f"binary-{name}.json"
    dest.write_text(json.dumps(data,separators=(",",":"),allow_nan=False),encoding="utf8")
