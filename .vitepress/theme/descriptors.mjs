import {extraNames,extraValues,magIndices} from './alloy-features.mjs'
import {labels,column} from './property-math.mjs'
import elements from './descriptor-data.json' with {type:'json'}
import {parseCsv} from './local-csv.mjs'
export const descriptors=['elements_n','S_mix_J_molK','r_mean_pm','delta_cov_pct','chi_mean','delta_chi','VEC']
const vec={}
for(const row of ['H - - - - - - - - - - - - - - - - He','Li Be - - - - - - - - - - B C N O F Ne','Na Mg - - - - - - - - - - Al Si P S Cl Ar','K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr','Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe','Cs Ba - Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn']){
 row.split(' ').forEach((el,i)=>{if(el!=='-')vec[el]=el==='He'?2:i<12?i+1:i-9})
}
function parseFormula(raw){
 const s=raw.trim().replace(/\s+/g,'')
 if(!s||s.length>500)throw Error('組成式を確認してください。')
 // Keep nested stoichiometric groups compact, even for large multipliers.
 const groups=[new Map()]
 const token=/\(|([A-Z][a-z]?|\))(\d+(?:\.\d+)?|\.\d+)?/y
 let pos=0
 while(pos<s.length){
  const match=token.exec(s)
  if(!match)throw Error('元素記号と原子数比で入力してください。')
  pos=token.lastIndex
  if(match[0]==='('){groups.push(new Map());continue}
  const [,el,n]=match
  const count=Number(n??1)
  if(!(count>0&&Number.isFinite(count)))throw Error('原子数比は正数です。')
  if(el===')'){
   if(groups.length===1||!groups.at(-1).size)throw Error('組成式の括弧を確認してください。')
   const inner=groups.pop(),outer=groups.at(-1)
   for(const [key,value] of inner)outer.set(key,(outer.get(key)??0)+value*count)
  }else{
   if(!Object.hasOwn(elements,el))throw Error('未収録の元素 '+el)
   const group=groups.at(-1)
   group.set(el,(group.get(el)??0)+count)
  }
 }
 if(groups.length!==1)throw Error('組成式の括弧を確認してください。')
 const [atoms]=groups
 const total=[...atoms.values()].reduce((a,b)=>a+b,0)
 const parts=[...atoms].map(([el,n])=>[el,n/total,...elements[el],vec[el]])
 if(!Number.isFinite(total)||parts.some(p=>p[1]===0))throw Error('原子数比の桁を確認してください。')
 const sum=fn=>parts.reduce((v,p)=>v+p[1]*fn(p),0)
 const complete=i=>parts.every(p=>Number.isFinite(p[i]))
 const mean=i=>complete(i)?sum(p=>p[i]):null
 const r=mean(2),chi=mean(3)
 return {fractions:parts.map(([e,c])=>[e,c]),values:[parts.length,-8.314462618*sum(p=>Math.log(p[1])),r,r?100*Math.sqrt(sum(p=>(1-p[2]/r)**2)):null,chi,chi==null?null:Math.sqrt(sum(p=>(p[3]-chi)**2)),mean(4)]}
}
export const describeFormula=raw=>parseFormula(raw).values
export function makeTable(text,table,mode='all'){
 const indices=table&&mode!=='basic'?magIndices(table).filter(k=>![39,45].includes(k)):[]
 const names=table?labels(table):[]
 const additions=indices.length?[...extraNames,...indices.map(i=>names[i])]:[]
 const [head,...rows]=parseCsv(text)
 const i=head.findIndex(h=>/^(formula|組成式|組成)$/i.test(h.trim()))
 if(i<0)throw Error('見出しに formula または 組成式 が必要です。')
 if(rows.length>10000||head.length+descriptors.length+additions.length>300)throw Error('生成列を含めて1万行・300列以内にしてください。')
 if(new Set([...head.map(k=>k.trim()),...descriptors,...additions]).size!==head.length+descriptors.length+additions.length)throw Error('入力列と生成列の見出しが重複しています。')
 const valid=[],bad=[]
 rows.forEach((r,j)=>{
  try{
   const {fractions,values}=parseFormula(r[i])
   if(indices.length){
    const atoms=fractions.map(([e,c])=>[table.elements[e],c,e])
    values.push(...extraValues(fractions,table),...indices.map(k=>column([atoms],k,table)[0]))
   }
   valid.push([...r,...values])
  }
  catch(e){bad.push((j+2)+'行目　'+e.message)}
 })
 return {head:[...head,...descriptors,...additions],valid,bad}
}
