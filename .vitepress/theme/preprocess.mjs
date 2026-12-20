import {numberValue} from './ml-data.mjs'

export function bounds(rows,i) {
 const sorted=rows.map(r=>numberValue(r[i])).filter(Number.isFinite).sort((a,b)=>a-b)
 if(sorted.length<4)return null
 const q=p=>{
  const x=(sorted.length-1)*p,j=Math.floor(x)
  return sorted[j]+(x-j)*(sorted[j+1]-sorted[j])
 }
 const a=q(.25),b=q(.75)
 return [a-1.5*(b-a),b+1.5*(b-a)]
}
export function arithmetic(x,op,y){
 const a=numberValue(x),b=numberValue(y)
 if(!Number.isFinite(a)||!Number.isFinite(b))return ''
 const z=({'+':a+b,'−':a-b,'×':a*b,'÷':a/b})[op]
 return Number.isFinite(z)?z:''
}
export function correlations(rows,target,cols){
 return cols.filter(i=>i!==target).map(i=>{
  let n=0,a=0,b=0,xx=0,yy=0,xy=0
  for(const row of rows){
   const x=numberValue(row[i]),y=numberValue(row[target])
   if(!Number.isFinite(x)||!Number.isFinite(y))continue
   const dx=x-a,dy=y-b
   n++;a+=dx/n;b+=dy/n
   xx+=dx*(x-a);yy+=dy*(y-b);xy+=dx*(y-b)
  }
  return {i,n,r:n>=3&&xx>0&&yy>0?xy/Math.sqrt(xx*yy):null}
 }).filter(p=>Number.isFinite(p.r)).sort((a,b)=>Math.abs(b.r)-Math.abs(a.r))
}
export function asCsv(rows){
 return rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n')
}
