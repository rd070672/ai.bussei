"""RISE: read 40 representative atomic configurations, validate against ZIP CRCs."""
import concurrent.futures as cf
from pathlib import Path
import sys,zipfile,struct,zlib,time,urllib.request as http
cache=Path(sys.argv[1])
url='https://zenodo.org/records/18066041/files/2000_Data.zip?download=1'
def read(a,b):
    for i in range(4):
        try:
            with http.urlopen(http.Request(url,headers={'Range':f'bytes={a}-{b-1}'}),timeout=35) as r:
                if r.status!=206:raise ValueError('Partial content required')
                blob=r.read()
                assert len(blob)==b-a
                return blob
        except Exception:
            if i==3:raise
            time.sleep(3+i*3)
start=715837918
toc=cache/'glass.toc'
if not toc.exists():toc.write_bytes(read(start,717140788))
z=zipfile.ZipFile(toc)
def extract(info):
    target=cache/Path(info.filename).name
    if target.exists() and zlib.crc32(target.read_bytes())==info.CRC:return
    a=info.header_offset+start
    b=a+info.compress_size+256
    archive=cache/'2000_Data.zip'
    if archive.exists() and archive.stat().st_size>=b:
        with archive.open('rb') as f:
            f.seek(a);raw=f.read(b-a)
    else:raw=read(a,b)
    pos=30+sum(struct.unpack('<HH',raw[26:30]))
    result=zlib.decompress(raw[pos:pos+info.compress_size],-15)
    assert zlib.crc32(result)==info.CRC
    target.write_bytes(result)
files=[z.getinfo(f'2000_Data/Cooling{n}_1a/{t}/Sort/ML{n}_1a_{t}_{frame}.txt') for n in range(10,14) for t in range(500,701,50) for frame in [1,200]]
with cf.ThreadPoolExecutor(3) as pool:list(pool.map(extract,files))
print(len(files))
