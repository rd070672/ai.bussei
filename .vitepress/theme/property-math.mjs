export function labels(table){
 return [...table.names.flatMap(name=>['minimum','maximum','range','mean','avg_dev','mode'].map(s=>'MagpieData '+s+' '+name)),...Object.keys(table.elements).map(s=>'fraction_'+s)]
}
export function parse(c,table){
 const pairs=[...c.matchAll(/([A-Z][a-z]?)([0-9]*\.?[0-9]*)/g)]
 const sum=pairs.reduce((s,a)=>s+Number(a[2]||1),0)
 return pairs.map(a=>[table.elements[a[1]],Number(a[2]||1)/sum,a[1]])
}
// ElementProperty(Magpie), using the imputed elemental table exported by matminer.
export function column(atoms,k,table){
 const j=Math.floor(k/6)
 if(j>=table.names.length){
  const name=Object.keys(table.elements)[k-table.names.length*6]
  return Float64Array.from(atoms,a=>a.find(e=>e[2]===name)?.[1]??0)
 }
 const type=k%6
 return Float64Array.from(atoms,a=>{
  let min=Infinity,max=-Infinity,mean=0,top=0
  for(const [x,w] of a){
   const v=x[j];min=Math.min(min,v);max=Math.max(max,v);mean+=v*w;top=Math.max(top,w)
  }
  if(type===0)return min
  if(type===1)return max
  if(type===2)return max-min
  if(type===3)return mean
  if(type===4)return a.reduce((s,[x,w])=>s+w*Math.abs(x[j]-mean),0)
  return a.reduce((s,[x,w])=>top-w<=1e-8+1e-5*top?Math.min(s,x[j]):s,Infinity)
 })
}
export function ranks(x){
 const counts=new Map()
 for(const v of x)counts.set(v,(counts.get(v)||0)+1)
 let pos=0
 for(const v of [...counts.keys()].sort((a,b)=>a-b)){
  const count=counts.get(v)
  counts.set(v,pos+(count+1)/2);pos+=count
 }
 return Float64Array.from(x,v=>counts.get(v))
}
export function corr(x,y){
 const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
 const m=mean(x),n=mean(y)
 let xx=0,yy=0,xy=0,dx=false,dy=false
 for(let i=0;i<x.length;i++){
  dx ||= x[i]!==x[0];dy ||= y[i]!==y[0]
  const a=x[i]-m,b=y[i]-n
  xx+=a*a;yy+=b*b;xy+=a*b
 }
 return dx&&dy&&xx&&yy?Math.max(-1,Math.min(1,xy/Math.sqrt(xx*yy))):null
}
export function columns(keys,indices,table){
 const unique=[...new Set(keys)],atoms=unique.map(k=>parse(k,table))
 const lookup=new Map(unique.map((s,i)=>[s,i]))
 const ids=Uint32Array.from(keys,s=>lookup.get(s))
 return indices.map(k=>{
  const vals=column(atoms,k,table)
  return Float64Array.from(ids,i=>vals[i])
 })
}
