"""Scalar MagNet release + representative cycles. See about.md for sampling."""
from pathlib import Path
import sys, gzip, json, hashlib
import numpy as np
import pyarrow.parquet as pq
from sklearn.neighbors import KNeighborsRegressor

cache=Path(sys.argv[1])
out=Path('data/lab')
out.mkdir(exist_ok=True)
def write(key,data):
    with (out/(key+'.json.gz')).open('wb') as f, gzip.GzipFile(fileobj=f,mode='wb',mtime=0,compresslevel=5) as g:
        g.write(json.dumps(data,separators=(',',':'),allow_nan=False).encode())

source=cache/'magnet.parquet'
print(hashlib.sha256(source.read_bytes()).hexdigest())
table=pq.read_table(source)
assert table.num_rows==775865
ids={v:i for i,v in enumerate(table['measurement_id'].to_pylist())}
def values(k):return table[k].to_numpy()
mats=values('material')
waves=values('excitation_type')
ok=values('quality_accepted')
freq=values('frequency_hz')/1e3
flux=values('flux_density_t')*1e3
temp=values('temperature_c')
bias=values('h_dc_a_per_m')
loss=values('volumetric_loss_w_per_m3')/1e3
duty=np.nan_to_num(values('duty_positive'))
negative=np.nan_to_num(values('duty_negative'))
features=np.column_stack([np.log(freq),np.log(flux),temp/100,bias/100,duty,negative])
assert np.isfinite(features[ok]).all() and (loss[ok]>0).all()
# Stable identifiers refer to the pinned scalar release (one-based).
reps={}
for f in sorted(cache.glob('wave-*.parquet')):
    tab=pq.read_table(f)
    for i,id in enumerate(tab['measurement_id'].to_pylist()):
        j=ids[id]
        if not ok[j]:continue
        key=(mats[j],waves[j],temp[j],round(np.log10(freq[j])*3))
        score=abs(flux[j]-80)+abs(bias[j])
        if key not in reps or score<reps[key][0]:
            reps[key]=(score,j,[[round(float(x)*1000,5),round(float(y),5)] for x,y in zip(tab['b_t'][i].as_py()[::4],tab['h_a_per_m'][i].as_py()[::4])])
index=[]
for m in sorted(set(mats)):
    cycles={j:points for _,j,points in reps.values() if mats[j]==m}
    assert cycles,m
    for wave in sorted(set(waves)):
        rows=np.flatnonzero((mats==m)&(waves==wave)&ok)
        if not len(rows):continue
        test=rows[::5]
        train=np.setdiff1d(rows,test)
        model=KNeighborsRegressor(n_neighbors=5,weights='distance')
        model.fit(features[train],np.log(loss[train]))
        pred=dict(zip(test,np.exp(model.predict(features[test])).round(6)))
        key='core-'+m+'-'+wave
        vals=[[int(i)+1,round(freq[i],4),round(flux[i],5),float(temp[i]),round(bias[i],5),round(loss[i],6),pred.get(i),round(duty[i],6) if duty[i] else None,round(negative[i],6) if negative[i] else None,cycles.get(i)] for i in rows]
        write(key,vals)
        index.append([m,wave,key,len(rows),sum(r[-1]!=None for r in vals)])
    print(m,len(cycles),flush=True)
assert sum(r[3] for r in index)==ok.sum()
write('core',index)
print(len(index),int(ok.sum()),len(reps))
