"""Lin 2025, doi:10.5281/zenodo.17356346 CC BY 4.0. Preserve source IDs and all intensities."""
import hashlib, io, json, sys, zipfile, gzip, math
from pathlib import Path
from urllib.request import urlopen

out=[]
for symbol,md5 in [('Ti','d5e496b8914b29c46cb18a5f65c431b2'),('S','245333f81ec15a35060202b8beefe621'),('Fe','7715e53aa00b47b25a515dfb1a4fb60f')]:
    raw=(Path(sys.argv[1])/('xanes'+symbol+'.zip')).read_bytes() if len(sys.argv)>1 else urlopen('https://zenodo.org/api/records/17356346/files/'+symbol+'.zip/content',timeout=60).read()
    assert hashlib.md5(raw).hexdigest()==md5
    z=zipfile.ZipFile(io.BytesIO(raw))
    for file in sorted(z.namelist()):
        if not file.endswith('.csv'): continue
        xy=[list(map(float,l.split(','))) for l in z.read(file).decode().strip().splitlines()]
        x,y=zip(*xy)
        assert len(x)==100 and all(b>a for a,b in zip(x,x[1:])) and all(math.isfinite(v) for v in y)
        name=Path(file).stem.split('-XANES')[0]
        i=max(range(1,len(x)-1),key=lambda j:(y[j+1]-y[j-1])/(x[j+1]-x[j-1]))
        out.append([symbol,name,x[i],x,y,file])
assert len(out)==133
print(min(r[2]-r[3][0] for r in out),min(r[3][-1]-r[2] for r in out),len(set(r[1] for r in out)))
dest=Path(__file__).resolve().parents[1]/'data/lab/xafs.json.gz'
dest.write_bytes(gzip.compress(json.dumps(out,separators=(',',':')).encode(),mtime=0))
