"""Select numerical data from the official MP 2026.09.28 summary (pyarrow).
Usage: python scripts/mp_release.py summary.parquet gga.parquet mixed.parquet r2scan.parquet
Data accessed 2026-12-20. A. Jain et al., doi:10.1063/1.4812323.
Sources:
https://materialsproject-build.s3.amazonaws.com/collections/thermo/version=2026-09-28/thermo_type=GGA_GGA%252BU/part-00000-05ebcbbc-3530-4cf6-8e52-6aca01f1baa7-c000.zstd.parquet
https://materialsproject-build.s3.amazonaws.com/collections/thermo/version=2026-09-28/thermo_type=GGA_GGA%252BU_R2SCAN/part-00000-1d7aaed7-c3a6-4ce9-9586-402e5daca4d4-c000.zstd.parquet
https://materialsproject-build.s3.amazonaws.com/collections/thermo/version=2026-09-28/thermo_type=r2SCAN/part-00000-d5fe54af-99ad-4173-9b37-de76c23177f4-c000.zstd.parquet
https://materialsproject-build.s3.amazonaws.com/collections/summary/version=2026-09-28/part-00000-2cc5f2cc-2a79-4051-b013-2f9dec6a302e-c000.zstd.parquet
"""
import collections
import gzip
import json
import math
from pathlib import Path
import sys

import pyarrow.parquet as pq

ROOT = Path(__file__).resolve().parents[1]
COLUMNS = ("deprecated material_id nelements composition_reduced formula_pretty chemsys "
           "symmetry density volume nsites formation_energy_per_atom energy_above_hull "
           "ordering total_magnetization_normalized_formula_units e_total e_electronic "
           "e_ionic bulk_modulus shear_modulus band_gap e_ij_max").split()
COMMON = ["material_id", "formula", "space_group", "elements_n", "nsites",
          "density_g_cm3", "volume_per_atom_A3", "gap_eV", "formation_eV_atom"]
EXTRA = {
    "mpDielectric": ["epsilon_static", "epsilon_electronic", "epsilon_ionic"],
    "mpPiezo": ["e_ij_max_C_m2"],
    "mpElastic": ["K_VRH_GPa", "G_VRH_GPa", "young_modulus_GPa", "poisson_ratio"],
    "mpMagnetic": ["ordering", "moment_muB_fu"],
}


# AWS includes restricted products. Never infer a licence from the bucket or
# material ID. Require both fields even for thermo (batch_id can be null).
# https://docs.materialsproject.org/materials-project-data-lakehouse/access-controlled-data
RIGHTS = ["builder_meta.license", "builder_meta.batch_id"]


def distributable(rec):
    meta = rec["builder_meta"]
    return meta["license"] == "BY-C" and meta["batch_id"] != "gnome_r2scan_statics"


def extract(path):
    parquet = pq.ParquetFile(path)
    if parquet.metadata.num_rows != 280159:
        raise ValueError("Expected MP 2026.09.28 summary")
    tables = {key: [] for key in EXTRA}
    active = 0
    for batch in parquet.iter_batches(columns=COLUMNS + RIGHTS, batch_size=8192):
        for rec in batch.to_pylist():
            if rec["deprecated"]:
                continue
            active += 1
            if not distributable(rec):
                continue
            elemental = rec["nelements"]
            if elemental != 2 and all(rec[c] is None for c in ("bulk_modulus", "e_total", "e_ij_max")):
                continue
            mid, formula = rec["material_id"], rec["formula_pretty"]
            e, sg, n = rec["formation_energy_per_atom"], rec["symmetry"], rec["nsites"]
            common = [mid, formula, sg["number"], elemental, n, round(rec["density"], 6),
                      round(rec["volume"]/n, 6), rec["band_gap"], e]
            if elemental == 2:
                if rec["ordering"] in {"FM", "FiM", "AFM", "NM"}:
                    tables["mpMagnetic"].append(common+[rec["ordering"], rec["total_magnetization_normalized_formula_units"]])
            if rec["e_total"] is not None:
                tables["mpDielectric"].append(common+[rec["e_total"], rec["e_electronic"], rec["e_ionic"]])
            if rec["e_ij_max"] is not None:
                tables["mpPiezo"].append(common+[rec["e_ij_max"]])
            if rec["bulk_modulus"] and rec["shear_modulus"]:
                k = dict(rec["bulk_modulus"])["vrh"]
                g = dict(rec["shear_modulus"])["vrh"]
                if k > 0 and g > 0:
                    tables["mpElastic"].append(common+[k, g, 9*k*g/(3*k+g), (3*k-2*g)/(6*k+2*g)])
    assert active == 271325
    return tables


def thermo(path, expected):
    # Formation energies in summary can be drawn from different thermodynamic
    # models. Only compare competing phases from a single thermo partition.
    parquet = pq.ParquetFile(path)
    if parquet.metadata.num_rows != expected:
        raise ValueError("Check the release and thermodynamic model")
    cols = ("deprecated material_id nelements composition_reduced formula_pretty "
            "chemsys symmetry formation_energy_per_atom energy_above_hull").split()
    bins = collections.defaultdict(list)
    incomplete = set()
    for batch in parquet.iter_batches(columns=cols + RIGHTS, batch_size=8192):
        for rec in batch.to_pylist():
            if rec["deprecated"] or rec["nelements"] != 2:
                continue
            if not distributable(rec):
                incomplete.add(rec["chemsys"])
                continue
            counts = dict(rec["composition_reduced"])
            a, b = sorted(counts)
            assert a+"-"+b == rec["chemsys"]
            e = rec["formation_energy_per_atom"]
            ref = rec["energy_above_hull"]
            assert math.isfinite(e) and math.isfinite(ref)
            bins[a+"-"+b].append([counts[b]/sum(counts.values()), e, rec["formula_pretty"],
                                  rec["material_id"], rec["symmetry"]["symbol"], ref])
    # Published hull distances are comparable only with unchanged phase sets.
    for system in incomplete:
        for row in bins.get(system, []):
            row[5] = None
    return bins


def encode(obj):
    return json.dumps(obj, separators=(",", ":"), allow_nan=False, sort_keys=True).encode()


if __name__ == "__main__":
    if len(sys.argv) != 5:
        raise SystemExit(__doc__)
    for key, expected, path in zip(("mp2026gga","mp2026","mp2026r2"), (152620,181820,154073), sys.argv[2:]):
        systems = thermo(path, expected)
        print(key, len(systems), sum(map(len, systems.values())))
        (ROOT/"src/public/thermo"/f"binary-{key}.json").write_bytes(encode(systems))
    values = extract(sys.argv[1])
    for key, rows in values.items():
        print(key, len(rows))
        table = {"header": COMMON+EXTRA[key], "rows": rows}
        (ROOT/"data/lab"/(key+".json.gz")).write_bytes(gzip.compress(encode(table), mtime=0))
