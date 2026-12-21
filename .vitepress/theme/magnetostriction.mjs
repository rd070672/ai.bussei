import {extraValues,extraNames,extraScale} from './alloy-features.mjs'
import {columns,labels,corr} from './property-math.mjs'
import {parseCsv} from './local-csv.mjs'

const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
export const finite=Number.isFinite
export function composition(formula,table){
 const parts=[...formula.matchAll(/([A-Z][a-z]?)(\d*\.?\d*)/g)]
 const amount=new Map()
 if(!formula||formula.length>96||parts.map(a=>a[0]).join('')!==formula)return null
 for(const [,el,n] of parts){
  if(!table.elements[el]||!(Number(n||1)>0))return null
  amount.set(el,(amount.get(el)||0)+Number(n||1))
 }
 const total=[...amount.values()].reduce((a,b)=>a+b,0)
 const fractions=[...amount].sort().map(([e,x])=>[e,x/total])
 if(fractions.some(([,x])=>x<1e-7))return null
 return {key:fractions.map(([e,x])=>e+x.toFixed(9)).join(''),fractions}
}
// Fixed descriptor scales in physical units, independent of the sample and response.
const descriptor=[0,6,7,10,11,12,18,20].map(i=>6*i+3)
const scale=[25,45,0.8,4,5,5,12,1]
export function describe(formula,table,extended=false){
 const c=composition(formula,table)
 if(!c)return null
 const features=columns([formula],descriptor,table).map(a=>a[0])
 const x=features.map((v,i)=>v/scale[i])
 if(extended){
  const plus=extraValues(c.fractions,table)
  features.push(...plus)
  x.push(...plus.map((v,i)=>v/extraScale[i]))
 }
 return {...c,formula,features,x}
}
export function grouped(records,target,table,extended=false){
 const groups=new Map()
 for(const r of records){
  if(!finite(r[target]))continue
  const d=describe(r.formula,table,extended)
  if(!groups.has(d.key))groups.set(d.key,{...d,family:r.family,values:[],formulas:new Set()})
  groups.get(d.key).formulas.add(r.formula)
  groups.get(d.key).values.push(r[target])
 }
 return [...groups.values()].map(r=>{
  const v=r.values.sort((a,b)=>a-b),i=v.length>>1
  return {...r,y:v.length%2?v[i]:(v[i]+v[i-1])/2}
 })
}
export function temperatureOK(r,mode='normal'){
 if(r.type!=='実験'||mode==='all')return true
 if(mode==='rt')return r.temp==='室温'||(r.temp>=280&&r.temp<=320)
 if(mode==='low')return finite(r.temp)&&r.temp<250
 return !finite(r.temp)||r.temp>=250
}
export function dataset(data,table){
 const groups=grouped(data.filter(r=>r.type==='第一原理計算'),'l100',table,true)
 const names=labels(table)
 return {key:'magnetostriction',header:['formula','lambda100_ppm',...descriptor.map(i=>names[i]),...extraNames],
  sourceRefs:Object.fromEntries(groups.map(g=>[g.formula,[...new Set(data.filter(r=>r.type==='第一原理計算'&&finite(r.l100)&&g.formulas.has(r.formula)).map(r=>r.ref))]])),
  rows:groups.map(g=>[g.formula,g.y,...g.features]),note:'公開対象の第一原理計算による λ₁₀₀（ppm）。同じ組成は構造をまたぐ中央値で、図からの概算を含みます。Magpie 平均値と追加指標を使用します。小標本のため学習結果は探索用です。出典は磁歪定数の予測ページを参照してください。'}
}
export function distance(a,b){
 const dx=a.x.reduce((s,v,i)=>s+(v-b.x[i])**2,0)/a.x.length
 if(!a.fractions)return dx
 const diff=new Map(a.fractions)
 for(const [e,v] of b.fractions)diff.set(e,(diff.get(e)||0)-v)
 return dx+4*[...diff.values()].reduce((s,v)=>s+v*v,0)+(a.family===b.family?0:2)
}
// Positive definite RBF kernel + diagonal regularization. Center only on training rows.
function similarity(a,b,width,kind){
 const x=distance(a,b)/(2*width*width)
 return kind==='rational'?1/(1+x):Math.exp(-x)
}
function fit(train,q,width,kind,cache){
 const kernel=cache||((a,b)=>similarity(a,b,width,kind))
 const avg=mean(train.map(a=>a.y)),n=train.length
 const L=Array.from(train,()=>new Float64Array(n)),w=new Float64Array(n)
 for(let i=0;i<n;i++){
  let z=train[i].y-avg
  for(let j=0;j<=i;j++){
   let v=kernel(train[i],train[j])
   for(let k=0;k<j;k++)v-=L[i][k]*L[j][k]
   L[i][j]=i===j?Math.sqrt(v+0.05):v/L[j][j]
   if(j<i)z-=L[i][j]*w[j]
  }
  w[i]=z/L[i][i]
 }
 let y=avg
 for(let i=n-1;i>=0;i--){
  for(let j=i+1;j<n;j++)w[i]-=L[j][i]*w[j]
  w[i]/=L[i][i]
  y+=w[i]*kernel(train[i],q)
 }
 return y
}
export function predict(rows,q,width=0.5,kind='gaussian'){
 if(!q)return null
 const train=rows.filter(r=>r.key!==q.key)
 if(train.length<3)return null
 const near=train.map(r=>({...r,d:distance(r,q)})).sort((a,b)=>a.d-b.d)
 const known=new Set(train.flatMap(r=>r.fractions?.map(([e])=>e)??[]))
 const unseen=q.fractions?.map(([e])=>e).filter(e=>!known.has(e))??[]
 return {value:fit(train,q,width,kind),near:near.slice(0,3),n:train.length,unseen,
  outside:!train.some(r=>r.family===q.family)||near[0].d>4*width*width||unseen.length>0}
}
export function validate(rows,width=0.5,kind='gaussian'){
 if(rows.length<4)return null
 const reference=rows.map(r=>r.y+(r.base??0))
 const indices=new Map(rows.map((r,i)=>[r,i]))
 const kernel=rows.map(a=>Float64Array.from(rows,b=>similarity(a,b,width,kind)))
 const lookup=(a,b)=>kernel[indices.get(a)][indices.get(b)]
 const y=rows.map(r=>fit(rows.filter(t=>t.key!==r.key),r,width,kind,lookup)+(r.base??0))
 const avg=mean(reference)
 const sst=reference.reduce((s,v)=>s+(v-avg)**2,0)
 const err=y.map((v,i)=>Math.abs(v-reference[i]))
 const naive=reference.map(v=>Math.abs(v-avg)*rows.length/(rows.length-1))
 return {reference,y,r:corr(reference,y),mae:mean(err),naive:mean(naive),
  r2:sst?1-err.reduce((s,v)=>s+v*v,0)/sst:null}
}
// B in MPa, stiffness in GPa. s = C11-C12 or C44.
export function lambda(axis,b,s){
 if(![100,111].includes(axis)||!finite(b)||!finite(s)||s<=0)return null
 const v=-(axis===100?2000:1000)*b/(3*s)
 return finite(v)?v+0:null
}
// A-B: [001]-[100], q=εzz or [110]-[1 -1 0], q=2εxy.
// All derivatives use unit strain (not percent), per atom.
export function electronic({volume,xi,orb,sf,up,down,slope}){
 if(![volume,xi,orb].every(finite)||volume<=0||xi<=0)return null
 const density=160.2176634/volume
 const bruno=-density*xi*orb/4
 const flip=finite(sf)?density*sf:null
 const delta=finite(up)&&finite(down)?down-up:null
 const total=finite(slope)?slope*density:null
 if(![bruno,flip,delta,total].every(x=>x===null||finite(x)))return null
 return {bruno,flip,delta,total,base:bruno+(flip??0)}
}
export const fields=['formula','direction','stiffness_GPa','volume_A3_atom','xi_meV','dDeltaML_dq','dDeltaEflip_dq_meV','d_up_eV','d_down_eV','B_ref_MPa']
export function correction(row,table){
 const {formula,s,up,down,volume,xi,orb,b}=row
 const d=composition(formula,table),e=electronic(row)
 if(!d||!e||!finite(up)||!finite(down)||!finite(s)||s<=0)return null
 // Predict residuals relative to Bruno alone; explicit spin-flip terms are compared separately.
 return {key:d.key,formula,base:e.bruno,y:finite(b)?b-e.bruno:null,orb,delta:e.delta,
  x:[e.delta/2,s/100,volume/15,xi/60,orb/0.1,e.bruno/20]}
}
export function readSeries(text,table){
 const [header,...rows]=parseCsv(text)
 if(header.join(',')!==fields.join(',')||rows.length>160)throw Error('テンプレートと同じ列順で、160 行以内にしてください。')
 const keys=new Set()
 return rows.map((r,i)=>{
  const [formula,axis,s,volume,xi,orb,sf,up,down,b]=r.map((v,j)=>j===0?v.trim():v.trim()===''?null:Number(v))
  const row={formula,s,volume,xi,orb,sf,up,down,b}
  const d=correction(row,table)
  if(!d||![100,111].includes(axis)||[sf,b].some(v=>v!==null&&!finite(v))||
    [s,volume,xi,orb,sf,up,down,b].some(v=>Math.abs(v)>1e6)||s<1e-5||volume<1e-5)
   throw Error((i+2)+' 行目の組成式・方向・数値を確認してください。空欄にできるのはスピン反転項と参照 B だけです。')
  const id=axis+'_'+d.key
  if(keys.has(id))throw Error((i+2)+' 行目の組成と方向が重複しています。同一条件にそろえ、各方向・組成につき 1 行にしてください。')
  keys.add(id)
  return {...d,axis,row}
 })
}

// One prediction of B per held-out composition. Use the stiffness of the
// same reported condition, never a mean stiffness pooled across sources.
export function convertedErrors(rows,groups,validation,axis){
 if(!validation)return null
 const pairs=[]
 for(const [i,g] of groups.entries()){
  const errors=[]
  for(const r of rows){
   if(!g.formulas.has(r.formula))continue
   const [l,b,s]=axis===100?[r.l100,r.b1,r.diff]:[r.l111,r.b2,r.c44]
   const pred=lambda(axis,validation.y[i],s)
   if(![l,b,pred].every(finite))continue
   errors.push(Math.abs(pred-l))
  }
  if(errors.length)pairs.push({formula:g.formula,error:mean(errors),n:errors.length})
 }
 if(!pairs.length)return null
 return {mae:mean(pairs.map(r=>r.error)),pairs,n:pairs.reduce((s,r)=>s+r.n,0)}
}

// Publication holdout. Other publications reporting the same composition are also masked.
export function publicationCV(records,target,table,extended,width,kind='gaussian'){
 const rows=records.filter(r=>finite(r[target]))
 const tests=[]
 for(const ref of new Set(rows.map(r=>r.ref))){
  const test=grouped(rows.filter(r=>r.ref===ref),target,table,extended)
  const held=new Set(test.map(r=>r.key))
  const train=grouped(rows.filter(r=>r.ref!==ref),target,table,extended).filter(g=>!held.has(g.key))
  if(train.length<3)continue
  const avg=mean(train.map(g=>g.y))
  for(const g of test){
   const y=fit(train,g,width,kind)
   tests.push({ref,formula:g.formula,train:train.length,value:g.y,y,baseline:avg})
  }
 }
 return tests.length?{tests,mae:mean(tests.map(g=>Math.abs(g.y-g.value))),naive:mean(tests.map(g=>Math.abs(g.baseline-g.value)))}:null
}
