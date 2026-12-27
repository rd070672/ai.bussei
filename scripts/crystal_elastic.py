"""Train VRH bulk and shear predictors on the local MP elasticity table.
Run after crystal_models.py. Requires NumPy and the sibling tools-bussei checkout.
"""
import hashlib
import json
import re
from pathlib import Path
import numpy as np

root = Path(__file__).resolve().parents[1]
theme = root/'.vitepress/theme/crystal'
tools = root.parent/'tools-bussei'
symbols = json.loads((theme/'weights.json').read_text('utf8'))['symbols']
source = json.loads((root/'src/public/data/mpElastic.json').read_text('utf8'))
assert source['header'][9:11]==['K_VRH_GPa','G_VRH_GPa']

def counts(formula):
    tokens=re.findall(r'[A-Z][a-z]?|[()]|[0-9]+',formula)
    assert ''.join(tokens)==formula
    stack=[np.zeros(99,dtype=int)]
    for i,s in enumerate(tokens):
        if s.isdigit():
            continue
        if s=='(':
            stack.append(np.zeros(99,dtype=int))
            continue
        n=int(tokens[i+1]) if i+1<len(tokens) and tokens[i+1].isdigit() else 1
        if s==')':
            group=stack.pop()
            stack[-1]+=n*group
        else:
            stack[-1][symbols.index(s)]+=n
    assert len(stack)==1
    return stack[0]//np.gcd.reduce(stack[0])

train,test=[],[]
for row in source['rows']:
    k,g=row[9:11]
    if not (1<=k<=600 and 1<=g<=600):
        continue
    c=counts(row[1])
    assert row[4]%c.sum()==0
    split=int(hashlib.sha256(c.astype('<i4').tobytes()).hexdigest(),16)%5
    (test if split==0 else train).append(np.r_[np.sqrt(c/c.sum()),np.log(row[6]),k,g])
train,test=np.array(train),np.array(test)
freq=(train[:,:99]>0).sum(0)
test=test[~(test[:,:99][:,freq==0]>0).any(1)]
mean,std=train[:,99].mean(),train[:,99].std()
x,v=train[:,:100].copy(),test[:,:100].copy()
for a in (x,v):
    a[:,99]=(a[:,99]-mean)/std
y=np.log(train[:,100:])
center=y.mean(0)
y-=center
def elastic(kg):
    k,g=kg.T
    return np.column_stack((g,9*k*g/(3*k+g),(3*k-2*g)/(2*(3*k+g))))

truth=elastic(test[:,100:])
result=dict(source=len(source['rows']),train=len(x),test=len(v),elements=freq.tolist(),mean=mean,std=std,center=center.tolist(),
            baseline=np.abs(np.median(elastic(train[:,100:]),axis=0)-truth).mean(0).tolist())

def save(method,layers):
    pred=v
    for w,b in layers:
        pred=pred@w+b
        if w.shape[1]!=2:
            pred=np.tanh(pred)
    est=elastic(np.exp(pred+center))
    mae=abs(est-truth).mean(0)
    r2=1-((est-truth)**2).sum(0)/((truth-truth.mean(0))**2).sum(0)
    result[method]=dict(weights=[[w.tolist(),b.tolist()] for w,b in layers],mae=mae.tolist(),r2=r2.tolist())
    print(method,len(x),len(v),mae,r2,flush=True)
    return est

if __name__=='__main__':
    for method in ['ridge','quadratic']:
        a=x if method=='ridge' else np.column_stack((x,x*x[:,99:100]))
        mu=a.mean(0)
        a=a-mu
        w=np.linalg.solve(a.T@a+np.eye(a.shape[1])*2,a.T@y)
        original=v
        if method=='quadratic':
            v=np.column_stack((v,v*v[:,99:100]))
        save(method,[(w,-mu@w)])
        v=original

    rng=np.random.default_rng(43)
    params=[rng.normal(0,.16,(100,64)),np.zeros(64),rng.normal(0,.12,(64,2)),np.zeros(2)]
    m=[np.zeros_like(p) for p in params]
    s=[np.zeros_like(p) for p in params]
    t=0
    for epoch in range(80):
        order=rng.permutation(len(x))
        for start in range(0,len(x),256):
            idx=order[start:start+256]
            u=x[idx]
            w,b,h,d=params
            z=np.tanh(u@w+b)
            delta=(z@h+d-y[idx])/len(idx)
            hidden=(delta@h.T)*(1-z*z)
            t+=1
            for j,grad in enumerate([u.T@hidden,hidden.sum(0),z.T@delta,delta.sum(0)]):
                m[j]=.9*m[j]+.1*grad
                s[j]=.999*s[j]+.001*grad**2
                params[j]-=.004*(m[j]/(1-.9**t))/(np.sqrt(s[j]/(1-.999**t))+1e-8)
    pred=save('nn',[(w,b),(h,d)])
    print('median',result['baseline'])
    blob=json.dumps(result,allow_nan=False,separators=(',',':'))+'\n'
    dest=tools/'.vitepress/theme/tools/crystal-ai'
    for folder in (theme,dest):
        (folder/'elastic-weights.json').write_text(blob,'utf8',newline='\n')
    charts=tools/'src/public/chemeleon2/screen-v1'
    for j,(key,label,lo,hi) in enumerate([('shear','G (GPa)',0,600),('young','E (GPa)',0,1200),('poisson','ν',-1,.5)]):
        vals=np.r_[truth[:,j],pred[:,j]]
        if j<2:
            hi=np.ceil(vals.max()/50)*50
        else:
            lo=np.floor(vals.min()*10)/10
        def point(x):
            return (x-lo)/(hi-lo)*350
        svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 470 470" font-family="sans-serif" font-size="15" fill="#252438" text-anchor="middle">',
             '<rect width="470" height="470" fill="white"/>',f'<text x="245" y="24">{label} · N = {len(v)} · R² = {result["nn"]["r2"][j]:.3f}</text>']
        for tick in np.linspace(lo,hi,6):
            x=point(tick)
            svg.append(f'<path stroke="#e4e2ed" d="M{69+x},45v350 M69,{395-x}h350"/><text x="{69+x}" y="418">{tick:g}</text><text x="47" y="{400-x}">{tick:g}</text>')
        svg.append('<path stroke="#605975" stroke-dasharray="6 4" d="M69,395L419,45"/><g fill="#6e38cd" fill-opacity=".36">')
        for a,b in zip(truth[:,j],pred[:,j]):
            svg.append(f'<circle cx="{69+point(a):.2f}" cy="{395-point(b):.2f}" r="2"/>')
        svg.append('</g><text x="245" y="448">Reference</text><text transform="translate(16 220) rotate(-90)">Prediction</text></svg>')
        (charts/(key+'.svg')).write_text('\n'.join(svg),'utf8')
