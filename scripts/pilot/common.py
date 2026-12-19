import os
for k in ['OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','OMP_NUM_THREADS']:
    os.environ[k]='1'
import json
from pathlib import Path
import numpy as np
cache=Path('.vitepress/.temp/pilot')
def read(key):
    return json.loads((cache/(key+'.json')).read_text(encoding='utf8'))
def save(key,obj):
    (cache/(key+'.json')).write_text(json.dumps(obj,ensure_ascii=False,allow_nan=False,separators=(',',':')),encoding='utf8')
def arrays(d):
    x,y=np.array(d['X'],float),np.array(d['y'],float)
    assert len(x)==len(y) and np.isfinite(x).all() and np.isfinite(y).all()
    return x,y
