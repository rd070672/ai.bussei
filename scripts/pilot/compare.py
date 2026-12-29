from common import np,arrays,read,save
from sklearn.ensemble import ExtraTreesRegressor,HistGradientBoostingRegressor,RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.neighbors import KNeighborsRegressor
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.compose import TransformedTargetRegressor
from sklearn.svm import SVR
from sklearn.metrics import r2_score,mean_absolute_error
from sklearn.model_selection import GroupKFold
from sklearn.base import clone

def scale(m):
    return make_pipeline(StandardScaler(),m)

trees=dict(n_estimators=64,min_samples_leaf=2,random_state=42,n_jobs=1)
models={
 'Ridge':scale(Ridge(alpha=1)),
 'kNN':scale(KNeighborsRegressor(n_neighbors=5,weights='distance')),
 'RF':RandomForestRegressor(**trees,max_depth=8),
 'Extra Trees':ExtraTreesRegressor(**trees),
 'HistGB':HistGradientBoostingRegressor(max_iter=80,max_leaf_nodes=15,learning_rate=.08,l2_regularization=1,early_stopping=False,random_state=42),
 'SVR':TransformedTargetRegressor(regressor=scale(SVR(C=2)),transformer=StandardScaler())
}
out=[]
for key in 'steel composites core magnets heusler ribbons process elastic dielectric thermoelectric glassmd transport phase papers'.split():
    d=read(key)
    X,y=arrays(d)
    groups=np.array(d['groups'])
    tr,te=d['train'],d['test']
    assert not set(groups[tr])&set(groups[te])
    x,t,g=X[tr],y[tr],groups[tr]
    scores=[]
    for name,m in models.items():
        cv=np.zeros_like(t)
        for a,b in GroupKFold(3).split(x,t,g):
            assert not set(g[a])&set(g[b])
            cv[b]=clone(m).fit(x[a],t[a]).predict(x[b])
        scores.append(dict(model=name,mae=mean_absolute_error(t,cv),r2=r2_score(t,cv)))
    scores.sort(key=lambda s:s['mae'])
    # The held-out groups are consulted only after the ranking is fixed.
    selected=scores[0]['model']
    def test(m):
        p=clone(models[m]).fit(x,t).predict(X[te])
        return dict(mae=mean_absolute_error(y[te],p),r2=r2_score(y[te],p),pred=p.tolist())
    res=dict(key=key,name=d['label'],target=d['target'],group=d['group'],features=d['features'],train=len(tr),test=len(te),scores=scores,selected=selected,hold=test(selected),rf=test('RF'),baseline=mean_absolute_error(y[te],np.full(len(te),t.mean())))
    pred=res['hold'].pop('pred')
    rf=res['rf'].pop('pred')
    res['points']=[[d['sourceRows'][i],float(y[i]),pred[j],rf[j]] for j,i in enumerate(te)]
    out.append(res)
    print(key,selected,res['hold'],res['rf'],flush=True)
save('comparison',out)
