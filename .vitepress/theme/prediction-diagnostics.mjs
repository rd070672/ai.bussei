// All plots and exports use the same sign as ml_error (prediction minus reference).
export function diagnostics(pairs){
 if(!pairs.length)return null
 let mean=0,ss=0,sse=0,abs=0,bias=0,worst=0,max=0,lo=Infinity,hi=-Infinity
 for(const [i,[y,p]] of pairs.entries()){
  if(!Number.isFinite(y)||!Number.isFinite(p))throw Error('Non-finite prediction pair')
  const d=y-mean
  mean+=d/(i+1);ss+=d*(y-mean)
  const e=p-y
  bias+=e;sse+=e*e;abs+=Math.abs(e)
  if(Math.abs(e)>max){max=Math.abs(e);worst=i}
  lo=Math.min(lo,y,p);hi=Math.max(hi,y,p)
 }
 const n=pairs.length,pad=((hi-lo)||Math.abs(hi)||1)*.07
 return {n,mae:abs/n,rmse:Math.sqrt(sse/n),bias:bias/n,r2:ss?1-sse/ss:null,worst,max,
  domain:[lo-pad,hi+pad],errorLimit:max*1.1||pad}
}
export function coverage(X,train,test){
 const bounds=X[0].map(()=>[Infinity,-Infinity])
 for(const i of train)X[i].forEach((v,j)=>{
  const b=bounds[j];b[0]=Math.min(b[0],v);b[1]=Math.max(b[1],v)
 })
 const outside=test.map(i=>X[i].flatMap((v,j)=>v<bounds[j][0]||v>bounds[j][1]?[j]:[]))
 return {bounds,outside,count:outside.filter(a=>a.length).length}
}
// Nested groups, selected independently of the response. Test rows are never sampled.
export function subsets(train,groups,rng){
 const keys=[...new Set(train.map(i=>groups[i]))]
 for(let i=keys.length-1;i>0;i--){
  const j=Math.floor(rng()*(i+1));[keys[i],keys[j]]=[keys[j],keys[i]]
 }
 const sizes=new Set([.25,.5,.75,1].map(f=>Math.ceil(f*keys.length)))
 return [...sizes].map(n=>{
  const selected=new Set(keys.slice(0,n))
  return train.filter(i=>selected.has(groups[i]))
 }).filter(rows=>rows.length>=10)
}
