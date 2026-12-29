import {partition} from './ml-forest.mjs'
function dot(a,b){let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s}
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length
export const regressors={elastic:'Elastic Net',pls:'PLS回帰',gam:'一般化加法モデル'}
export const supervised=m=>m==='rf'||Object.hasOwn(regressors,m)
export function correlation(x,y){
 const a=avg(x),b=avg(y)
 let xx=0,yy=0,xy=0
 for(let i=0;i<x.length;i++){const u=x[i]-a,v=y[i]-b;xx+=u*u;yy+=v*v;xy+=u*v}
 return xx&&yy?xy/Math.sqrt(xx*yy):null
}
// X is column-major. PLS1 NIPALS, back-transform the deflated scores to original X.
function pls(X,y,k){
 const beta=X.map(()=>0),rot=[],load=[],res=y.slice()
 for(let h=0;h<Math.min(X.length,k);h++){
  const w=X.map(c=>dot(c,res)),norm=Math.sqrt(dot(w,w))
  if(norm<1e-9)break
  const weight=w.map(v=>v/norm),r=weight.slice()
  for(let j=0;j<h;j++){
   const a=dot(load[j],weight)
   for(let l=0;l<r.length;l++)r[l]-=a*rot[j][l]
  }
  const t=y.map((_,i)=>X.reduce((s,c,j)=>s+c[i]*weight[j],0)),tt=dot(t,t)
  if(tt<1e-10)break
  const q=dot(t,res)/tt,p=X.map(c=>dot(c,t)/tt)
  rot.push(r);load.push(p)
  X.forEach((c,j)=>{
   beta[j]+=r[j]*q
   for(let i=0;i<c.length;i++)c[i]-=p[j]*t[i]
  })
  for(let i=0;i<t.length;i++)res[i]-=q*t[i]
 }
 return {beta,steps:rot.length}
}
// Piecewise linear additive splines, or elastic net on linear terms.
// Coordinate descent on centered basis columns; ridge penalty for the splines.
function fit(X,y,{method,alpha,ratio,knots},notify){
 const gam=method==='gam',terms=[],n=y.length
 const residual=y.slice(),beta=X.map(()=>0)
 const l1=gam?0:alpha*ratio,l2=alpha-l1
 X.forEach((c,j)=>{
  if(!dot(c,c))return
  let grid=[]
  if(gam){
   const sorted=c.slice().sort((a,b)=>a-b)
   grid=[...new Set(Array.from({length:knots},(_,i)=>sorted[Math.round(i*(n-1)/(knots-1))]))]
  }
  for(let z=0;z<(gam?grid.length:1);z++){
   const left=grid[z-1],mid=grid[z],right=grid[z+1]
   const evalAt=gam?v=>v===mid?1:v<mid?left==null?1:Math.max(0,(v-left)/(mid-left)):right==null?1:Math.max(0,(right-v)/(right-mid)):v=>v
   const a=c.map(evalAt),center=avg(a)
   for(let i=0;i<n;i++)a[i]-=center
   const d=dot(a,a)/n
   if(d>1e-15)terms.push({a,j,center,d,evalAt,b:0})
  }
 })
 const limit=n<30000?1200:350
 let steps=0,converged=false
 for(;steps<limit;steps++){
  let delta=0
  for(const t of terms){
   const s=dot(t.a,residual)/n+t.d*t.b
   const value=Math.sign(s)*Math.max(0,Math.abs(s)-l1)/(t.d+l2)
   const diff=value-t.b
   if(!diff)continue
   for(let i=0;i<n;i++)residual[i]-=diff*t.a[i]
   t.b=value;delta=Math.max(delta,Math.abs(diff))
  }
  if(steps%10===0)notify(steps/limit)
  if(delta<1e-6){converged=true;break}
 }
 for(const t of terms)beta[t.j]+=t.b
 return {steps:Math.min(steps+1,limit),converged,beta:gam?null:beta,terms}
}
export function regression(X,y,groups,rng,options,notify=()=>{},split){
 const {method,components=3,alpha=.03,ratio=.5,knots=6}=options
 if(!(alpha>0&&alpha<=10&&ratio>=0&&ratio<=1&&Number.isInteger(knots)&&knots>=3&&knots<=12&&Number.isInteger(components)&&components>=1&&components<=20))throw Error('モデルの設定を確認してください。')
 if(method==='gam'&&X[0].length>64)throw Error('一般化加法モデルでは説明変数を64列以内に絞ってください。')
 const {train,test}=split??partition(groups,rng)
 const col=X[0].map((_,j)=>Float64Array.from(train,i=>X[i][j]))
 const mean=col.map(avg),dev=col.map((c,j)=>Math.sqrt(c.reduce((s,v)=>s+(v-mean[j])**2,0)/c.length))
 const base=avg(train.map(i=>y[i])),scale=Math.sqrt(train.reduce((s,i)=>s+(y[i]-base)**2,0)/train.length)
 if(!scale)throw Error('学習用の目的変数が一定です。')
 const z=(v,j)=>dev[j]?(v-mean[j])/dev[j]:0
 col.forEach((c,j)=>{for(let i=0;i<c.length;i++)c[i]=z(c[i],j)})
 const Y=Float64Array.from(train,i=>(y[i]-base)/scale)
 const model=method==='pls'?pls(col,Y,components):fit(col,Y,{method,alpha,ratio,knots},notify)
 const contribution=i=>{
  const result=col.map(()=>0)
  if(model.beta)return model.beta.map((b,j)=>scale*b*z(X[i][j],j))
  for(const t of model.terms)result[t.j]+=scale*t.b*(t.evalAt(z(X[i][t.j],t.j))-t.center)
  return result
 }
 const contributions=test.map(contribution)
 const trainMae=options.curve?avg(train.map(i=>Math.abs(y[i]-contribution(i).reduce((a,b)=>a+b,base)))):null
 const pred=contributions.map(r=>r.reduce((a,b)=>a+b,base))
 const scores=model.beta||col.map((_,j)=>avg(contributions.map(r=>Math.abs(r[j]))))
 const truth=test.map(i=>y[i]),meanY=avg(truth)
 const sse=truth.reduce((s,v,i)=>s+(v-pred[i])**2,0),sst=truth.reduce((s,v)=>s+(v-meanY)**2,0)
 return {trainMae,test,pred,base,contributions,scores,train:train.length,steps:model.steps,converged:model.converged,
  mae:avg(truth.map((v,i)=>Math.abs(v-pred[i]))),rmse:Math.sqrt(sse/test.length),r2:sst?1-sse/sst:null,
  naive:avg(truth.map(v=>Math.abs(v-base)))}
}
