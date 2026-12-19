from common import np,read,save,arrays
from scipy.spatial.distance import cdist
from scipy.linalg import solve_triangular
from scipy.special import ndtr

def choose(K,ids,observed,method):
    # No hidden response enters either the posterior or the acquisition function.
    obs=(observed-observed.mean())/max(observed.std(),1e-9)
    L=np.linalg.cholesky(K[np.ix_(ids,ids)]+.02*np.eye(len(ids)))
    v=solve_triangular(L,K[ids,:],lower=True)
    mu=solve_triangular(L,obs,lower=True)@v
    sd=np.sqrt(np.maximum(1-(v*v).sum(axis=0),1e-14))
    delta=mu-obs.max()
    z=delta/sd
    score=mu if method=='greedy' else delta*ndtr(z)+sd*np.exp(-.5*z*z)/np.sqrt(2*np.pi)
    score[ids]=-np.inf
    return int(np.argmax(score))

def simulate(key,direction,unit):
    d=read(key)
    X,y=arrays(d)
    x,idx=np.unique(X,axis=0,return_inverse=True)
    idx=idx.flatten()
    vals=direction*np.array([np.median(y[idx==i]) for i in range(len(x))])
    # All candidate coordinates are known before the first query.
    z=(x-x.mean(0))/np.where(x.std(0)>0,x.std(0),1)
    dist=cdist(z,z)
    r=np.sqrt(5)*dist/np.median(dist[dist>0])
    K=(1+r+r*r/3)*np.exp(-r)
    names=['EI','greedy','random']
    curves={k:[] for k in names}
    trace=[]
    for seed in range(100):
        perm=np.random.default_rng(seed).permutation(len(x))
        for name in names:
            ids=perm[:10].tolist()
            for j in range(10,30):
                i=int(perm[j]) if name=='random' else choose(K,ids,vals[ids],name)
                assert i not in ids
                ids.append(i)
            if seed==0:
                trace.append([name,[[int(i),float(vals[i]*direction)] for i in ids]])
            curves[name].append(np.maximum.accumulate(vals[ids])[9:])
    cutoff=float(np.quantile(vals,.95))
    results=[]
    for name in names:
        a=np.array(curves[name])
        b=np.array(curves['random'])
        assert np.array_equal(a[:,0],b[:,0])
        best=a[:,-1]
        results.append(dict(name=name,mean=(a.mean(0)*direction).tolist(),
          hits=(a>=cutoff).sum(0).tolist(),top=(a==vals.max()).sum(0).tolist(),
          median=float(np.median(best)*direction),wins=int((best>b[:,-1]).sum()),ties=int((best==b[:,-1]).sum()),
          regret=float(vals.max()-best.mean())))
        print(key,len(x),name,results[-1]['mean'][-1],results[-1]['hits'][-1],results[-1]['top'][-1],results[-1]['wins'],results[-1]['ties'])
    return dict(key=key,label=d['label'],n=len(x),unit=unit,direction=direction,cutoff=cutoff*direction,optimum=float(vals.max()*direction),results=results,trace=trace,features=d['features'],candidates=x.tolist())
save('bayes',[simulate('steel',1,'MPa'),simulate('composites',-1,'A/m')])
