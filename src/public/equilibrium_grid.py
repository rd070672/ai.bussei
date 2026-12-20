"""python equilibrium_grid.py input.tdb Al Zn 300 1000 25 result.json
Requires pycalphad 0.11.2. No TDB parameters are included in the output.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
import pycalphad
from pycalphad import Database, equilibrium, variables as v


def calculate(path, a, b, start, stop, step, source):
    db = Database(str(path))
    comps = [a.upper(), b.upper()]
    if len(set(comps)) != 2 or not set(comps) <= db.elements:
        raise ValueError("Select two distinct elements in the TDB")
    if "VA" in db.elements:
        comps.append("VA")
    if not 0 < start < stop or step <= 0 or (stop-start)/step > 500:
        raise ValueError("Check temperature range and step")
    temps = np.arange(start, stop+1e-8, step)
    fractions = np.arange(1,100)/100
    eq = equilibrium(db, comps, sorted(db.phases),
                     {v.P:101325, v.N:1, v.T:temps, v.X(comps[1]):fractions})
    # Preserve separate composition sets when a phase exhibits a miscibility gap.
    points = []
    for i, t in enumerate(temps):
        for j, x in enumerate(fractions):
            pt = eq.isel(T=i, **{"X_"+comps[1]: j})
            phases = [(str(name), round(float(n),8), round(float(y),8))
                      for name, n, y in zip(pt.Phase.values.ravel(), pt.NP.values.ravel(),
                                            pt.X.sel(component=comps[1]).values.ravel())
                      if name and n > 1e-8]
            g = float(pt.GM.values.item())
            if (np.isfinite(g) and abs(sum(p[1] for p in phases)-1)<1e-5 and
                    abs(sum(p[1]*p[2] for p in phases)-x)<1e-5):
                points.append([float(t), j+1, round(g,4), phases])
    if not points:
        raise ValueError("No converged grid points")
    return dict(elements=[a.capitalize(), b.capitalize()], tdb=path.name,
                sha256=hashlib.sha256(path.read_bytes()).hexdigest(), source=source,
                pressure=101325, engine="pycalphad "+pycalphad.__version__, points=points)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tdb", type=Path)
    parser.add_argument("first")
    parser.add_argument("second")
    for arg in ("start","stop","step"):
        parser.add_argument(arg,type=float)
    parser.add_argument("output",type=Path)
    parser.add_argument("--source",default="User TDB")
    args = parser.parse_args()
    result = calculate(args.tdb,args.first,args.second,args.start,args.stop,args.step,args.source)
    print(args.tdb.name, len(result["points"]))
    args.output.write_text(json.dumps(result,allow_nan=False,separators=(",",":")),encoding="utf8")
