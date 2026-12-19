// The full-cubic subset is selected during extraction. Do not transfer labels to other structures.
import {composition} from './magnetostriction.mjs'
export const doi='https://doi.org/10.48505/nims.5794'
export const targets={lambda:'λ₁₀₀ (ppm) [1]',split:'3d 重心差 (eV)',polar:'スピン分極率 P'}
export function joinDos(data,records,table){
 const [header,...rows]=data
 if(header[8]!=='d_split_eV'||header.length!==19)throw Error('DOS version')
 const key=formula=>composition(formula,table)?.key
 const counts=new Map()
 const labels=new Map(records.filter(r=>r.ref===1&&r.family==='ホイスラー系').map(r=>[key(r.formula),r]))
 const entries=rows.map(row=>{
  const k=key(row[0])
  counts.set(k,(counts.get(k)||0)+1)
  return {row,k}
 })
 return entries.map(({row,k})=>{
  const ref=k&&counts.get(k)===1?labels.get(k):null
  return {row,formula:row[0],key:k,lambda:ref?.l100??null,split:row[8],polar:row[5],
   family:ref?(ref.formula.startsWith('Co3')?'Co₃Z':'Co₂'+ref.formula.match(/^Co2([A-Z][a-z]?)/)[1]+'Z'):null}
 })
}
export function dosInputs(rows,header,target){
 // Exclude exact definitions and their operands.
 const excluded=target==='split'?[6,7,8]:target==='polar'?[3,4,5]:[]
 const indices=header.map((_,i)=>i).filter(i=>i>=2&&!excluded.includes(i))
 return {header:indices.map(i=>header[i]),rows:rows.map(r=>indices.map(i=>r.row[i]))}
}
// Fixed units, no selection using the outcome or a univariate correlation ranking.
export function dosModel(rows){
 const cols=[8,9,10,11,12,18],scales=[2,2,2,1,1,1]
 return rows.filter(r=>Number.isFinite(r.lambda)&&cols.every(i=>Number.isFinite(r.row[i])))
  .map(r=>({formula:r.formula,key:r.key,x:cols.map((j,i)=>r.row[j]/scales[i]),y:r.lambda}))
}
