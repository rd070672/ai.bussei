"""Optional streaming preparation for the Matbench PBE gap table."""
import json, hashlib, gzip, sys
from pathlib import Path
from collections import Counter
import spglib

def structures(path):
    dec = json.JSONDecoder()
    with gzip.open(path, 'rt', encoding='utf8') as f:
        buf = f.read(1000000).split('"data": [',1)[1]
        while True:
            pos = 0
            while True:
                try:
                    obj, end = dec.raw_decode(buf, pos)
                except ValueError:
                    break
                yield obj
                pos = end
                if buf[pos:pos+1] == ']':
                    return
                if buf[pos:pos+2] != ', ':
                    break
                pos += 2
            buf = buf[pos:]
            block = f.read(500000)
            if not block:
                if buf.strip() not in (']}', ''):
                    raise ValueError('incomplete stream')
                break
            buf = (buf+block).lstrip(', ')

def prepare(folder):
    with (folder/'mp.tsv').open('w',encoding='utf8') as out:
        for i,(s,y) in enumerate(structures(folder/'matbench_mp_gap.gz')):
            els=[site['species'][0]['element'] for site in s['sites']]
            assert all(len(site['species'])==1 and site['species'][0]['occu']==1 for site in s['sites'])
            atoms=Counter(els)
            formula=''.join(k+(str(v) if v>1 else '') for k,v in atoms.items())
            cell=(s['lattice']['matrix'],[site['abc'] for site in s['sites']],[els.index(e)+1 for e in els])
            group=spglib.get_spacegroup(cell,symprec=0.01)
            fingerprint=hashlib.sha256(json.dumps(cell).encode()).hexdigest()[:20]
            print(i,formula,y,group.split('(')[-1][:-1] if group else '-',fingerprint,sep='\t',file=out)
    assert i==106112
if __name__=='__main__':
    prepare(Path(sys.argv[1]))
