from common import np,read,save,arrays
from sklearn.model_selection import GroupKFold
from sklearn.ensemble import HistGradientBoostingClassifier,ExtraTreesClassifier
from sklearn.metrics import roc_auc_score,balanced_accuracy_score,brier_score_loss
from sklearn.manifold import Isomap
from sklearn.neighbors import kneighbors_graph
from scipy.sparse.csgraph import connected_components
from scipy.spatial.distance import cdist
from scipy.spatial import Delaunay
from sklearn.decomposition import PCA

def glass():
    d=read('glass')
    x,y=arrays(d)
    methods=np.array([s[0] for s in d['meta']])
    groups=np.array(d['groups'])
    assert set(methods)=={'meltspin','sputtering'}
    x=np.column_stack((x,methods=='sputtering'))
    models={'HistGB':HistGradientBoostingClassifier(max_iter=80,max_leaf_nodes=15,learning_rate=.08,l2_regularization=1,early_stopping=False,random_state=42),
            'Extra Trees':ExtraTreesClassifier(n_estimators=128,min_samples_leaf=2,max_features=1.,random_state=42)}
    scores=[]
    for name,m in models.items():
        p=np.full(len(x),np.nan)
        for a,b in GroupKFold(5).split(x,y,groups):
            assert not set(groups[a])&set(groups[b])
            p[b]=m.fit(x[a],y[a]).predict_proba(x[b])[:,1]
        assert np.isfinite(p).all()
        scores.append(dict(model=name,auc=roc_auc_score(y,p),ba=balanced_accuracy_score(y,p>=.5),brier=brier_score_loss(y,p)))
        m.fit(x,y)
    print('glass',len(y),len(set(groups)),scores)
    systems=[]
    for method in ['meltspin','sputtering']:
        keys,counts=np.unique(groups[methods==method],return_counts=True)
        for key in keys[np.argsort(-counts,kind='stable')[:8]]:
            ids=np.flatnonzero((methods==method)&(groups==key))
            els=key.split('-')
            assert len(els)==3
            cols=[d['features'].index(e+'_at_pct') for e in els]
            coords=x[ids][:,cols]
            assert np.allclose(coords.sum(1),100,atol=.1)
            if np.linalg.matrix_rank(coords[:,:2]-coords[0,:2])<2:continue
            hull=Delaunay(coords[:,:2])
            # Interior ternary grid plus observed points; no pure or binary compositions.
            grid=np.array([[a,b,100-a-b] for a in range(2,99,2) for b in range(2,100-a,2)])
            grid=grid[hull.find_simplex(grid[:,:2])>=0]
            pts=np.unique(np.vstack((grid,coords)),axis=0)
            inp=np.zeros((len(pts),x.shape[1]))
            inp[:,cols]=pts
            inp[:,-1]=method=='sputtering'
            predictions=[m.predict_proba(inp)[:,1] for m in models.values()]
            observed={tuple(c):[] for c in coords}
            for c,j in zip(coords,ids):observed[tuple(c)].append(y[j])
            rows=[]
            for i,c in enumerate(pts):
                actual=observed.get(tuple(c),[])
                rows.append([*c,*[round(float(p[i]),5) for p in predictions],int(sum(actual)),len(actual)])
            systems.append(dict(method=method,key=key,n=len(ids),points=rows))
    print('systems',[(s['key'],s['n']) for s in systems])
    return dict(n=len(y),systems=systems,scores=scores,groups=len(set(groups)))

def membership(x):
    D=cdist(x,x,'sqeuclidean')
    np.fill_diagonal(D,np.inf)
    boundary=np.partition(D,4,axis=1)[:,4,None]
    tol=np.maximum(1e-18,boundary*1e-10)
    less=D<boundary-tol
    tied=(~less)&(D<=boundary+tol)
    return less+tied*((5-less.sum(axis=1,keepdims=True))/tied.sum(axis=1,keepdims=True))

def spectra(key):
    d=read(key)
    x,y=arrays(d)
    z=(x-x.mean(0))/x.std(0,ddof=1)
    assert np.isfinite(z).all()
    base=membership(z)
    entries=[]
    for k in [0,3,4,5,6,8,10]:
        if k and connected_components(kneighbors_graph(z,k),directed=False,return_labels=False)>1:
            entries.append(dict(k=k,score=None,xy=[]))
            continue
        xy=(Isomap(n_neighbors=k,eigen_solver='dense') if k else PCA(n_components=2)).fit_transform(z)
        score=float((base*membership(xy)).sum()/(5*len(x)))
        entries.append(dict(k=k,score=score,xy=xy.round(7).tolist()))
    print(key,[(e['k'],e['score']) for e in entries])
    return dict(key=key,names=[a[1] for a in d['meta']],edge=y.tolist(),maps=entries)
save('visual',dict(glass=glass(),spectra=[spectra('xanes'),spectra('mn')]))
