import {parse,column,labels,ranks,corr} from './property-math.mjs'
self.onmessage=({data:{keys,y,table,metric}})=>{
 const unique=[...new Set(keys)],atoms=unique.map(s=>parse(s,table))
 const lookup=new Map(unique.map((s,i)=>[s,i]))
 const ids=Uint32Array.from(keys,s=>lookup.get(s)),n=labels(table).length
 const scores=[],target=metric?ranks(y):y
 for(let k=0;k<n;k++){
  const values=column(atoms,k,table)
  const x=Float64Array.from(ids,i=>values[i])
  const c=corr(metric?ranks(x):x,target)
  if(c!=null)scores.push([k,c])
  if(k%10===0)self.postMessage({progress:Math.floor(100*k/n)})
 }
 self.postMessage({scores})
}
