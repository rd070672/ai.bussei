import {supervised,regression,correlation} from './regression.mjs'
import {Matrix,EigenvalueDecomposition} from 'ml-matrix'
import {UMAP} from 'umap-js'
import {coverage,subsets} from './prediction-diagnostics.mjs'
import {forest} from './ml-forest.mjs'

export const limits={elastic:250000,pls:250000,gam:250000,isomap:350,rf:5000,pca:250000,tsne:1000,umap:5000}
export function random(seed=42){
 return ()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
 }
}
export function standardize(X){
 const n=X.length,avg=X[0].map(()=>0),sd=avg.slice()
 for(const row of X)for(let j=0;j<avg.length;j++)avg[j]+=row[j]/n
 for(const row of X)for(let j=0;j<avg.length;j++)sd[j]+=(row[j]-avg[j])**2/(n-1)
 for(let j=0;j<avg.length;j++){
  sd[j]=Math.sqrt(sd[j])
  if(X.every(row=>row[j]===X[0][j])||!Number.isFinite(sd[j])||sd[j]===0)throw Error('説明変数の'+(j+1)+'列目が一定、または数値範囲外です。選択から外してください。')
 }
 return X.map(r=>r.map((v,j)=>(v-avg[j])/sd[j]))
}
// A rare element can disappear when a preset is sampled. Keep the column
// indices so exports can distinguish columns used from columns omitted.
export function projectInput(rows){
 const keep=[],omitted=[]
 rows[0].forEach((v,j)=>(rows.some(row=>row[j]!==v)?keep:omitted).push(j))
 if(keep.length<2)throw Error('抽出した行で値が変化する説明変数が2列以上必要です。列かシード値を変更してください。')
 return {keep,omitted,z:standardize(omitted.length?rows.map(row=>keep.map(j=>row[j])):rows)}
}
export function pca(X){
 const x=new Matrix(X)
 const e=new EigenvalueDecomposition(x.transpose().mmul(x),{assumeSymmetric:true})
 const values=e.realEigenvalues,idx=values.map((_,i)=>i).sort((a,b)=>values[b]-values[a])
 const total=values.reduce((s,v)=>s+v,0)
 const variance=idx.map(i=>Math.max(0,values[i])/total)
 const axes=idx.slice(0,2).map(i=>e.eigenvectorMatrix.getColumn(i))
 return {xy:x.mmul(new Matrix(axes).transpose()).to2DArray(),axes,variance}
}

// Exact symmetric t-SNE with a binary search for the entropy of each row.
export function tsne(X,perplexity,rng,notify){
 const n=X.length,p=new Float64Array(n*n),q=new Float64Array(n*n)
 for(let i=0;i<n;i++){
  let min=Infinity
  for(let j=0;j<n;j++){
   if(i===j)continue
   let d=0
   for(let k=0;k<X[i].length;k++)d+=(X[i][k]-X[j][k])**2
   q[i*n+j]=d;min=Math.min(min,d)
  }
  let low=0,high=Infinity,beta=1,sum
  for(let step=0;step<50;step++){
   sum=0
   let weighted=0
   for(let j=0;j<n;j++){
    if(j===i)continue
    const d=q[i*n+j]-min
    const w=Math.exp(-beta*d)
    p[i*n+j]=w;sum+=w;weighted+=w*d
   }
   const delta=Math.log(sum)+beta*weighted/sum-Math.log(perplexity)
   if(Math.abs(delta)<1e-6)break
   if(delta>0)low=beta
   else high=beta
   beta=high===Infinity?2*beta:(low+high)/2
  }
  for(let j=0;j<n;j++)p[i*n+j]/=sum
 }
 for(let i=0;i<n;i++)for(let j=0;j<i;j++)p[i*n+j]=(p[i*n+j]+p[j*n+i])/(2*n)
 const y=Float64Array.from({length:2*n},()=>.0002*(rng()-.5))
 const vel=new Float64Array(2*n),g=vel.slice(),gain=vel.slice().fill(1)
 const eta=Math.max(10,n/12)
 for(let t=0;t<450;t++){
  let z=0
  for(let i=0;i<n;i++)for(let j=0;j<i;j++){
   const dx=y[2*i]-y[2*j],dy=y[2*i+1]-y[2*j+1]
   const w=1/(1+dx*dx+dy*dy)
   z+=2*w;q[i*n+j]=w
  }
  g.fill(0)
  const factor=t<90?4:1
  for(let i=0;i<n;i++)for(let j=0;j<i;j++){
   const w=q[i*n+j],f=4*(factor*p[i*n+j]-w/z)*w
   const a=f*(y[2*i]-y[2*j]),b=f*(y[2*i+1]-y[2*j+1])
   g[2*i]+=a;g[2*j]-=a;g[2*i+1]+=b;g[2*j+1]-=b
  }
  const center=[0,0]
  for(let k=0;k<y.length;k++){
   gain[k]=g[k]*vel[k]<0?gain[k]+.2:Math.max(.01,gain[k]*.8)
   vel[k]=(t<90?.5:.8)*vel[k]-eta*gain[k]*g[k]
   y[k]+=vel[k];center[k%2]+=y[k]/n
  }
  for(let k=0;k<y.length;k++)y[k]-=center[k%2]
  if(t%15===0)notify(t/450)
 }
 return X.map((_,i)=>[y[2*i],y[2*i+1]])
}

// Symmetric k-NN graph, geodesics, classical metric MDS.
export function isomap(x,k){
 const n=x.length
 const dist=x.map(a=>x.map(b=>Math.sqrt(a.reduce((sum,v,i)=>sum+(v-b[i])**2,0))))
 const d=x.map((_,i)=>Float64Array.from(x,(_,j)=>i===j?0:Infinity))
 for(let i=0;i<n;i++){
  const order=x.map((_,j)=>j).filter(j=>j!==i).sort((a,b)=>dist[i][a]-dist[i][b])
  for(const j of order.slice(0,k))d[j][i]=d[i][j]=dist[i][j]
 }
 for(let m=0;m<n;m++)for(let i=0;i<n;i++){
  const s=d[i][m]
  if(Number.isFinite(s))for(let j=0;j<n;j++)if(s+d[m][j]<d[i][j])d[i][j]=s+d[m][j]
 }
 if(d[0].some(v=>!Number.isFinite(v)))throw Error('近傍グラフが分断されました。近傍数を増やして再実行してください。')
 const means=d.map(r=>r.reduce((s,v)=>s+v*v,0)/n),mean=means.reduce((s,v)=>s+v,0)/n
 const gram=new Matrix(d.map((r,i)=>Array.from(r,(v,j)=>-.5*(v*v-means[i]-means[j]+mean))))
 const ev=new EigenvalueDecomposition(gram,{assumeSymmetric:true})
 const vals=ev.realEigenvalues
 const idx=vals.map((_,i)=>i).sort((a,b)=>vals[b]-vals[a]).slice(0,2)
 return x.map((_,i)=>idx.map(j=>Math.sqrt(Math.max(0,vals[j]))*ev.eigenvectorMatrix.get(i,j)))
}
export function analyze({method,X,y,groups,seed,neighbors,minDist,maxDepth=8,...config},notify=()=>{}){
 const rng=random(seed)
 const ids=Array.from({length:X.length},(_,i)=>i)
 const limit=limits[method]
 if(ids.length>limit){
  for(let i=0;i<limit;i++){
   const k=i+Math.floor(rng()*(ids.length-i))
   ;[ids[i],ids[k]]=[ids[k],ids[i]]
  }
  ids.length=limit
  ids.sort((a,b)=>a-b)
 }
 const rows=ids.map(i=>X[i]),m=rows.length
 if(m<(supervised(method)?20:method==='pca'?3:6))throw Error('有効な行が不足しています。選択した列の欠測を確認してください。')
 if(supervised(method)){
  const Y=ids.map(i=>y[i]),G=ids.map(i=>groups[i])
  const run=(split,randomSource,progress)=>method==='rf'
   ?forest(rows,Y,G,randomSource,progress,maxDepth,split,config.curve)
   :regression(rows,Y,G,randomSource,{method,...config},progress,split)
  const start=performance.now()
  const res=run(null,rng,x=>notify(x*(config.curve ? .4:1)))
  if(config.curve!==undefined)res.elapsed=performance.now()-start
  if(!res.pred.every(Number.isFinite)||!Number.isFinite(res.rmse))throw Error('予測値が数値範囲外です。単位を調整してください。')
  const held=new Set(res.test),train=rows.map((_,i)=>i).filter(i=>!held.has(i))
  res.coverage=coverage(rows,train,res.test)
  if(config.curve){
   const sizes=subsets(train,G,random(seed))
   res.curve=sizes.map((part,j)=>{
    const finish=x=>notify(.4+.6*(j+x)/sizes.length)
    try{
     const fit=part.length===train.length?res:run({train:part,test:res.test},random(seed),finish)
     if(!Number.isFinite(fit.mae)||!Number.isFinite(fit.trainMae)||fit.converged===false)return null
     return {n:part.length,train:fit.trainMae,test:fit.mae}
    }catch(error){
     if(!/一定|分散|成分/.test(error.message))throw error
     return null
    }finally{finish(1)}
   }).filter(Boolean)
  }
  return {...res,R:correlation(res.pred,res.test.map(i=>y[ids[i]])),ids:res.test.map(i=>ids[i]),xy:res.test.map((i,k)=>[y[ids[i]],res.pred[k]])}
 }
 const {z,keep,omitted}=projectInput(rows)
 if(method==='pca')return {...pca(z),ids,keep,omitted}
 if(method==='isomap'){
  const k=Math.min(neighbors,m-1)
  return {xy:isomap(z,k),k,ids,keep,omitted}
 }
 const k=Math.min(neighbors,method==='umap'?m-1:Math.max(2,Math.floor((m-1)/3)))
 const xy=method==='tsne'?tsne(z,k,rng,notify):new UMAP({nComponents:2,nNeighbors:k,minDist,nEpochs:250,random:rng}).fit(z,i=>{if(i%10===0)notify(i/250)})
 if(!xy.every(r=>r.every(Number.isFinite)))throw Error('座標を計算できませんでした。近傍数や列を変更してください。')
 return {xy,ids,k,keep,omitted}
}
