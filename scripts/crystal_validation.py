"""Re-evaluate exported (not refitted) models on their exact unseen compositions."""
import base64
import csv
import json
import numpy as np
from crystal_models import cache, out, alex, mp, features
import crystal_elastic as el

models=json.loads((out/'weights.json').read_text('utf8'))
elastic=json.loads((out/'elastic-weights.json').read_text('utf8'))
methods=['nn','ridge','quadratic']
charts=[]

def chart(y,preds,meta,j,alternate=False):
    ok=np.isfinite(y)
    y=y[ok]
    lo=min(y.min(),0,*[v[ok,j].min() for v in preds])
    hi=max(y.max(),0,*[v[ok,j].max() for v in preds])
    step=10.**np.floor(np.log10((hi-lo)/4))
    step*=next(m for m in [1,2,2.5,5,10] if step*m>=(hi-lo)/4)
    lo=float(np.floor(lo/step)*step)
    hi=float(np.ceil(hi/step)*step)
    entry=dict(lo=lo,hi=hi,n=len(y),ticks=round((hi-lo)/step)+1)
    for name,p in zip(methods,preds):
        pred=p[ok,j]
        err=y-pred
        assert np.isfinite(err).all()
        if not alternate:assert np.isclose(np.mean(abs(err)),meta[name]['mae'][j],atol=2e-5)
        mse=float(np.mean(err**2))
        r2=1-mse/float(np.var(y))
        # Quantize for plotting only. Scores use the original unrounded pairs.
        xy=(np.column_stack((y,pred))-lo)/(hi-lo)
        assert xy.min()>=-1e-9 and xy.max()<=1+1e-9
        points=base64.b64encode(np.rint(xy*65535).astype('<u2').tobytes()).decode()
        entry[name]=dict(mse=mse,r2=r2,points=points)
    if alternate:
        charts[j]['dft']=entry
    else:
        charts.append(entry)
    print(len(charts),len(y),[(round(entry[m]['r2'],4),f"{entry[m]['mse']:.6g}") for m in methods])

def network(name,x):
    buf=np.fromfile(out/(name+'.bin'),dtype='<f4').astype(float)
    def take(n):
        nonlocal buf
        a,buf=buf[:n],buf[n:]
        return a
    m=4 if name=='structure' else 2
    x=(x-take(109))/take(109)
    scale=take(m)
    for n in [128,96,m]:
        x=x@take(n*x.shape[1]).reshape(n,-1).T+take(n)
        if n!=m:
            x=x/(1+np.exp(-x))
    assert not len(buf)
    return x*scale

def evaluate(name,train,test):
    meta=models[name]
    seen={row.tobytes() for row in train[:,:99].round(8)}
    valid=test[[row.tobytes() not in seen for row in test[:,:99].round(8)]]
    if name=='stability':
        valid=valid[~(valid[:,:99][:,np.array(meta['elements'])==0]>0).any(1)]
    preds=[]
    for m in methods:
        if m=='nn':
            p=network(name,valid[:,:109])
        else:
            w=np.array(meta[m]['weights'])
            a=features(valid,meta['mean'],meta['std'],1 if m=='ridge' else 2)
            p=a@w[:,1:].T+w[:,0]
        if name=='structure':
            p=np.maximum(p[:,:3],0)
        else:
            p[:,1]=np.maximum(0,p[:,1])
            single=(valid[:,:99]>0).sum(1)==1
            p[:,0]=np.where(single,p[:,1]/1000,np.minimum(p[:,0],p[:,1]/1000))
        preds.append(p)
    for j,y in enumerate(valid[:,109:].T):
        assert np.isfinite(y).sum()==meta['test'][j]
        chart(y,preds,meta,j)
    if name=='structure':
        with (cache/'validation-pairs.csv').open(encoding='utf8') as f:
            rows=list(csv.DictReader(f))
        assert len(rows)==len(valid)
        for j,key in enumerate(['gap_dft_eV','abs_mag_dft_muB_A3','bulk_ml_target_GPa']):
            assert np.allclose([float(r[key] or 'nan') for r in rows],valid[:,109+j],equal_nan=True)
        actual=np.array([float(r['bulk_dft_GPa'] or 'nan') for r in rows])
        assert np.isfinite(actual).sum()==348
        chart(actual,preds,meta,2,True)

evaluate('structure',alex('train'),alex('val'))
evaluate('stability',np.vstack((mp('train'),mp('val'))),mp('test'))
preds=[]
for m in methods:
    a=el.v
    if m=='quadratic':
        a=np.column_stack((a,a*a[:,99:100]))
    for w,b in elastic[m]['weights']:
        a=a@np.array(w)+b
        if a.shape[1]!=2:a=np.tanh(a)
    preds.append(el.elastic(np.exp(a+elastic['center'])))
for j,y in enumerate(el.truth.T):
    chart(y,preds,elastic,j)
(out/'validation.json').write_text(json.dumps(charts,allow_nan=False,separators=(',',':'))+'\n','utf8',newline='\n')
