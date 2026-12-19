// All internal objectives are maximized. No held-out objective enters the posterior.
export function front(Y){
 const best=[]
 let hi=-Infinity
 for(const i of Y.map((_,i)=>i).sort((i,j)=>Y[j][0]-Y[i][0]||Y[j][1]-Y[i][1])){
  if(Y[i][1]>hi){best.push(i);hi=Y[i][1]}
 }
 return best.reverse()
}
export function hyper(Y,ref){
 let prev=ref[0],area=0
 for(const i of front(Y)){
  const [x,y]=Y[i]
  if(x>prev&&y>ref[1]){area+=(x-prev)*(y-ref[1]);prev=x}
 }
 return area
}
// E[(normal - threshold)+], Hart approximation for the Gaussian CDF.
export function ei(u,s,t){
 if(s<1e-12)return Math.max(u-t,0)
 const z=(u-t)/s,p=1/(1+.2316419*Math.abs(z)),g=Math.exp(-z*z*.5)/Math.sqrt(2*Math.PI)
 const q=g*p*(.319381530+p*(-.356563782+p*(1.781477937+p*(-1.821255978+p*1.330274429))))
 return Math.max(0,(u-t)*(z<0?q:1-q)+s*g)
}
// Integrate expected non-dominated area in vertical strips (independent GPs).
export function ehvi(mu,sd,points,ref){
 let left=ref[0],value=0
 const ex=x=>ei(mu[0],sd[0],x)
 for(const [x,y] of points){
  if(x<=left||y<=ref[1])continue
  value+=Math.max(0,ex(left)-ex(x))*ei(mu[1],sd[1],y)
  left=x
 }
 return value+ex(left)*ei(mu[1],sd[1],ref[1])
}
function range(v){return Math.max(...v)-Math.min(...v)}
const avg=v=>v.reduce((s,x)=>s+x,0)/v.length
export function simulate(pool,options){
 const {targets,signs,initial,budget,seed,scale=1}=options
 const multi=targets.length===2
 if(multi&&targets[0]===targets[1])throw Error('異なる目的変数を選んでください。')
 const cols=pool.header,ti=targets.map(h=>cols.indexOf(h))
 const fi=pool.features.filter(h=>!targets.includes(h)).map(h=>cols.indexOf(h))
 const ids=pool.rows.map((_,i)=>i).filter(i=>[...ti,...fi].every(j=>Number.isFinite(pool.rows[i][j])))
 const n=ids.length
 if(n<=initial||n<4)throw Error('有効な候補が不足しています。目的変数や初期点数を変更してください。')
 const Y=ids.map(i=>ti.map((j,k)=>pool.rows[i][j]*signs[k]))
 if(ti.some((_,j)=>!range(Y.map(y=>y[j]))))throw Error('変化のある目的変数を選んでください。')
 const features=fi.filter(j=>range(ids.map(i=>pool.rows[i][j]))>0)
 if(!features.length)throw Error('残りの入力が一定です。別の目的変数を選んでください。')
 const X=features.map(j=>{
  const v=ids.map(i=>pool.rows[i][j]),m=avg(v),sd=Math.sqrt(avg(v.map(x=>(x-m)**2)))
  return v.map(x=>(x-m)/sd)
 })
 const K=ids.map((_,i)=>Float64Array.from(ids,(_,j)=>{
  let d=0
  for(const x of X)d+=(x[i]-x[j])**2
  const r=Math.sqrt(5*d/X.length)/scale
  return (1+r+r*r/3)*Math.exp(-r)
 }))
 let state=seed>>>0
 const order=ids.map((_,i)=>i)
 for(let i=0;i<n;i++){
  state=(Math.imul(state,1664525)+1013904223)>>>0
  const j=i+Math.floor(state/4294967296*(n-i))
  ;[order[i],order[j]]=[order[j],order[i]]
 }
 const cap=Math.min(n,budget)
 const chosen=[],steps=[],active=new Set(order),updates=[]
 const variance=new Float64Array(n).fill(1)
 const observe=i=>{
  chosen.push(i);active.delete(i)
  const a=K[i].slice()
  for(const row of updates)for(let j=0;j<n;j++)a[j]-=row[j]*row[i]
  const denom=Math.sqrt(variance[i]+.02)
  for(let j=0;j<n;j++){
   a[j]/=denom
   variance[j]=Math.max(0,variance[j]-a[j]*a[j])
  }
  updates.push(a)
 }
 order.slice(0,initial).forEach(observe)
 const start=chosen.map(i=>Y[i])
 const ref=ti.map((_,j)=>{
  const v=start.map(y=>y[j])
  return Math.min(...v)-.1*(range(v)||Math.abs(v[0])||1)
 })
 const metric=v=>multi?hyper(v,ref):Math.max(...v.map(y=>y[0]))
 const optimum=metric(Y)
 while(true){
  const seen=chosen.map(i=>Y[i]),count=chosen.length
  const base=metric(seen),rand=order.slice(0,count),random=metric(rand.map(i=>Y[i]))
  const points=multi?front(seen).map(i=>seen[i]):[]
  const models=ti.map((_,d)=>{
   const v=seen.map(y=>y[d]),mean=avg(v),sd=Math.sqrt(avg(v.map(x=>(x-mean)**2)))||Math.abs(mean)*.1||1
   const pred=new Float64Array(n).fill(mean)
   for(let j=0;j<count;j++){
    const i=chosen[j],a=updates[j],w=(v[j]-pred[i])/Math.sqrt(.02+1-updates.slice(0,j).reduce((s,b)=>s+b[i]*b[i],0))
    for(let k=0;k<n;k++)pred[k]+=w*a[k]
   }
   return {pred,sd}
  })
  let next=-1,top=-1
  const pending=[]
  for(const i of active){
   const mu=models.map(m=>m.pred[i]),sd=models.map(m=>Math.sqrt(variance[i])*m.sd)
   const gain=multi?ehvi(mu,sd,points,ref):ei(mu[0],sd[0],base)
   if(gain>top){next=i;top=gain}
   pending.push({i,mu,sd,gain})
  }
  steps.push({count,chosen:chosen.slice(),rand,base,random,pending,next})
  if(count>=cap)break
  observe(next)
 }
 return {steps,ref,optimum,Y,ids:ids.map(i=>pool.ids[i]),features:features.map(i=>cols[i]),multi}
}
