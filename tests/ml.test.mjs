import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze,standardize,pca,random} from '../.vitepress/theme/ml-math.mjs'
import {explain,predictTree,partition} from '../.vitepress/theme/ml-forest.mjs'
import {describe,prepare,preset} from '../.vitepress/theme/ml-data.mjs'
import {readFileSync} from 'node:fs'
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)
const sum=a=>a.reduce((s,v)=>s+v,0)
const X=Array.from({length:150},(_,i)=>[i%11,Math.floor(i/2),Math.cos(i)])
const args={X,groups:X.map(r=>r[1]),y:X.map(r=>r[1]**2),method:'rf',seed:42,neighbors:10,minDist:.15}

test('SHAP matches explicit coalition enumeration with repeated splits',()=>{
 const leaf=(value,n)=>({value,n})
 function node(f,left,right,cut=1){
  const n=left.n+right.n
  return {feature:f,cut,left,right,n,value:(left.n*left.value+right.n*right.value)/n}
 }
 const root=node(0,node(1,node(0,leaf(-2,3),leaf(4,7),.5),leaf(5,4)),node(2,leaf(0,1),leaf(12,2)))
 for(const x of [[0,0,0],[.9,0,2],[2,0,2],[0,2,2]]){
  function v(mask,n=root){
   if(!n.left)return n.value
   if(mask&(1<<n.feature))return v(mask,x[n.feature]<=n.cut?n.left:n.right)
   return (n.left.n*v(mask,n.left)+n.right.n*v(mask,n.right))/n.n
  }
  const phi=explain(root,x)
  for(let j=0;j<3;j++){
   let expected=0
   for(let mask=0;mask<8;mask++)if(!(mask&(1<<j))){
    const w=[1,2,4].filter(bit=>bit&mask).length===1?1/6:1/3
    expected+=w*(v(mask|(1<<j))-v(mask))
   }
   close(expected,phi[j])
  }
  close(sum(phi)+root.value,predictTree(root,x))
 }
})
test('Forest keeps groups together and cannot learn from held-out y',()=>{
 const result=analyze(args)
 const {train,test}=partition(args.groups,random(42))
 assert.deepEqual(result.ids,test)
 const seen=new Set(train.map(i=>args.groups[i]))
 for(const i of test)assert.ok(!seen.has(args.groups[i]))
 const other=analyze({...args,y:args.y.map((v,i)=>test.includes(i)?v+1000:v)})
 assert.deepEqual(result.pred,other.pred)
 assert.deepEqual(result.shap,other.shap)
 assert.ok(result.r2>.7&&result.mae<result.naive)
 result.pred.forEach((v,i)=>close(result.base+sum(result.shap[i]),v))
 assert.throws(()=>partition(X.map(()=>1),random(42)))
})
test('PCA standardized and uncorrelated, complete explained variance',()=>{
 const z=standardize(X),r=pca(z)
 close(sum(r.variance),1)
 close(sum(r.xy.map(([x,y])=>x*y)),0)
 close(sum(z.map(r=>r[0]**2))/(X.length-1),1)
 assert.throws(()=>standardize([[0,1],[0,2]]))
})
test('PCA, t-SNE and UMAP coordinates ignore the target and reproduce the seed',()=>{
 const x=Array.from({length:60},(_,i)=>[i%2*8+(i%5)*.2,i%2*5+Math.cos(i)])
 for(const method of ['pca','tsne','umap']){
  const r=analyze({...args,X:x,method})
  const s=analyze({...args,X:x,method,y:args.y.map(v=>-v)})
  assert.deepEqual(r.xy,s.xy)
  const neighbors=r.xy.map(([a,b],i)=>r.xy.map(([c,d],j)=>[i===j?Infinity:Math.hypot(a-c,b-d),j]).sort(([u],[v])=>u-v)[0][1])
  assert.ok(neighbors.filter((j,i)=>j%2===i%2).length>=50,method)
 }
})
test('CSV numeric filtering, leakage exclusions and row indices',()=>{
 const t={key:'local',header:['row','x','UTS_MPa','yield_ratio','C_wt_pct','name'],rows:[[1,0,25,.2,'0','a'],[2,1,42,.3,'','b'],[3,2,31,.5,'1e-2','c']]}
 const d=describe(t)
 assert.equal(d.target,2)
 assert.deepEqual(d.features,[4])
 const ds=prepare(t,d.features,d.target,-1)
 assert.deepEqual(ds.ids,[0,2])
 assert.deepEqual(ds.X,[[0],[.01]])
 assert.deepEqual(ds.y,[25,31])
})
test('Steel model predicts tensile strength from composition only',async()=>{
 const t=await preset('steel',k=>JSON.parse(readFileSync(new URL('../data/'+k+'.json',import.meta.url))))
 const {features,target,group}=describe(t)
 assert.equal(t.header[group],'formula')
 assert.equal(features.length,13)
 assert.ok(features.every(i=>t.header[i].endsWith('_wt_pct')))
 const r=analyze({...args,...prepare(t,features,target,group)})
 assert.equal(r.train+r.ids.length,312)
 assert.ok(r.mae<r.naive)
 r.pred.forEach((v,i)=>close(v,r.base+sum(r.shap[i])))
})
