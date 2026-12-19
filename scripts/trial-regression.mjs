import assert from 'node:assert/strict'
import {analyze} from '../.vitepress/theme/ml-math.mjs'
export const seeds=[42,77,123,157,2026]
export function fit(ds,features,seed,maxDepth=8){
 const r=analyze({...ds,method:'rf',seed,maxDepth})
 let discrepancy=0
 r.ids.forEach((id,j)=>{
  assert.equal(ds.y[id],r.xy[j][0])
  const diff=Math.abs(r.base+r.shap[j].reduce((a,b)=>a+b,0)-r.pred[j])
  assert(diff<1e-8*Math.max(1,Math.abs(r.pred[j])))
  discrepancy=Math.max(discrepancy,diff)
 })
 const top=r.scores.map((score,i)=>[features[i],score]).sort((a,b)=>b[1]-a[1]).slice(0,3)
 return {seed,maxDepth,train:r.train,test:r.ids.length,r2:r.r2,mae:r.mae,rmse:r.rmse,naive:r.naive,discrepancy,top}
}
export function evaluate(name,t,ds,info){
 if(ds.X.length<20){
  assert.throws(()=>analyze({...ds,method:'rf',seed:42}),/有効な行が不足/)
  return {scores:[],reason:'n<20'}
 }
 const scores=[]
 for(const seed of seeds){
  for(const depth of [8,5])scores.push(fit(ds,info.features,seed,depth))
 }
 return {scores}
}
