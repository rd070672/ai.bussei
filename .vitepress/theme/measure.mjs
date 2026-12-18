import {parseCsv} from './local-csv.mjs'
export const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
export const rmse=(a,b)=>Math.sqrt(mean(a.map((v,i)=>(v-b[i])**2)))
export function mix(y,a,b){
 const d=a.map((v,i)=>v-b[i])
 const den=d.reduce((s,v)=>s+v*v,0)
 if(den<1e-12)return null
 const f=Math.min(1,Math.max(0,d.reduce((s,v,i)=>s+v*(y[i]-b[i]),0)/den))
 const fit=d.map((v,i)=>b[i]+v*f)
 return {f,fit,error:rmse(y,fit)}
}
export function inputTable(text,cols){
 const rows=parseCsv(text)
 if(rows[0].length!==cols||rows.length<4)throw Error('見出しと3行以上のデータが必要です。列数も確認してください。')
 const values=rows.slice(1).map(r=>r.map(v=>v.trim()?Number(v):NaN))
 if(values.some(r=>r.some(v=>!Number.isFinite(v))))throw Error('空欄や数値以外のセルがあります。')
 return values
}
export function normalize(values,grid){
 if(values.some(([x],i)=>i&&x<=values[i-1][0]))throw Error('エネルギーは重複のない昇順にしてください。')
 if(values[0][0]>grid[0]||values.at(-1)[0]<grid.at(-1))throw Error('測定範囲が不足しています。対象の吸収端とエネルギー単位を確認してください。')
 let i=0
 const y=grid.map(x=>{
  while(values[i+1][0]<x)i++
  const [a,v]=values[i],[b,w]=values[i+1]
  return v+(w-v)*(x-a)/(b-a)
 })
 const a=mean(y.slice(0,10)),b=mean(y.slice(-10))
 if(!(b>a))throw Error('吸収端の段差を確認してください。')
 return y.map(v=>(v-a)/(b-a))
}
export function derivative(y){
 return y.map((_,i)=>(y[Math.min(i+1,y.length-1)]-y[Math.max(i-1,0)])*(i===0||i===y.length-1?2:1))
}
