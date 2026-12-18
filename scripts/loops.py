"""Fetch selected MagNet sequence row groups without downloading 6 GB of waveforms."""
from pathlib import Path
import concurrent.futures as cf
import urllib.request as http
import time, sys
import pyarrow.parquet as pq

base = 'https://huggingface.co/datasets/minjiechen/MagNet/resolve/b07e355860adaa8ed7ac91c39a5179817836e9e9/releases/magnet-steady-state-training-ready/'
cache = Path(sys.argv[1])

def part(task):
    i, group=task
    url = base + f'data/sequence/full/part-{i:05d}.parquet'
    def read(region):
        for attempt in range(3):
            try:
                req = http.Request(url, headers={'Range':'bytes='+region})
                with http.urlopen(req,timeout=90) as res:
                    if res.status!=206: raise ValueError('Range not supported')
                    return res.read()
            except Exception:
                if attempt==2: raise
                time.sleep(3)
    footer=cache/f'footer-{i}'
    if not footer.exists(): footer.write_bytes(read('-245760'))
    info=pq.ParquetFile(footer).metadata
    g=info.row_group(group)
    start=g.column(0).dictionary_page_offset
    end=g.column(3).dictionary_page_offset+g.column(3).total_compressed_size
    f=cache/(f'wave-{i}-{group}.parquet' if group else f'wave-{i}.parquet')
    if not f.exists():
        import tempfile
        with tempfile.TemporaryFile() as buf:
            buf.write(b'PAR1')
            buf.seek(start)
            buf.write(read(str(start)+'-'+str(end-1)))
            buf.write(footer.read_bytes())
            buf.seek(0)
            t=pq.ParquetFile(buf).read_row_group(group)
        assert t.num_rows==g.num_rows
        pq.write_table(t,f)
    print(i,info.num_row_groups,end,flush=True)
with cf.ThreadPoolExecutor(3) as t:list(t.map(part,[(i,0) for i in range(13)]+[(4,14),(6,4),(7,8),(8,16)]))
