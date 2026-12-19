// Curated title patterns. Co-occurrence is evidence of a mention, not a measured property.
export const materials=[
 ['グラフェン',/\bgraphene\b/],['二次元材料',/\b(?:2d|two[- ]dimensional|monolayers?)\b/],
 ['薄膜',/\b(?:thin[- ]films?|thin[- ]layers?|multilayers?|epitaxial)\b/],
 ['非晶質・ガラス',/\b(?:amorphous|glasses|glass|glassy)\b/],
 ['合金',/\balloys?\b/],['酸化物',/\boxides?\b/],['半導体',/\bsemiconduct(?:ors?|ing)\b/],
 ['ペロブスカイト',/\bperovskites?\b/],['量子ドット',/\bquantum[- ]dots?\b/],
 ['反強磁性体',/\bantiferromagn\w*/],['強磁性体',/\bferromagn\w*/],
 ['カゴメ格子',/\bkagome\b/],['超伝導体',/\bsuperconductors?\b/],
 ['高分子',/\bpolymer\w*/],['ナノ粒子',/\bnanoparticles?\b/],['ヘテロ構造',/\bheterostructures?\b/],
 ['モアレ系',/\bmoir[eé]\b/],['遷移金属',/\btransition[- ]metals?\b/],
 ['トポロジカル絶縁体',/\btopological insulators?\b/],['半金属',/\bsemimetals?\b/]
]
export const properties=[
 ['磁性',/\b(?:magnetic|magnets?|magnetism|magnetization|magnetisation)\b/],
 ['超伝導',/\b(?:superconductivity|superconducting|cooper pairs?)\b/],
 ['電気伝導',/\b(?:conductivity|conductance|resistivity|electron transport|charge transport)\b/],
 ['輸送現象',/\btransport\b/],['熱特性',/\b(?:thermal|thermoelectric|heat)\b/],
 ['弾性・力学特性',/\b(?:elastic\w*|strength|mechanical|plasticity|fracture)\b/],
 ['光学特性',/\b(?:optic\w*|photoluminescence|absorption|luminescence)\b/],
 ['誘電・強誘電性',/\b(?:dielectric\w*|ferroelectric\w*|permittivity)\b/],
 ['ホール効果',/\bhall\b/],['スピン軌道相互作用',/\bspin[- ]orbit\b/],
 ['電子構造',/\b(?:electronic structure|band[- ]?gap|band structure|electronic states?)\b/],
 ['フォノン',/\bphonon\w*/],['スピン',/\bspin\w*/],['励起子',/\bexciton\w*/],
 ['相転移',/\bphase transitions?\b/],['トポロジー',/\btopolog\w*/],
 ['拡散',/\bdiffusi\w*/],['異方性',/\banisotrop\w*/]
]
export const methods=[['機械学習',/\b(?:machine learning|deep learning|neural networks?)\b/],['第一原理計算',/\b(?:first[- ]principles|ab initio|dft|density functional)\b/],['分子動力学',/\bmolecular dynamics\b/],['スキルミオン',/\bskyrm\w*/],['交替磁性',/\baltermagn\w*/]]
const lower=t=>t.toLowerCase().replace(/[–−—]/g,'-')
export function annotate(data){
 const names=(dict,title)=>dict.filter(([,re])=>re.test(title)).map(([k])=>k)
 return data.map(r=>{
  const title=lower(r.title)
  const a=names(materials,title),b=names(properties,title)
  return {r,title,a,b,terms:[...a,...b,...names(methods,title)]}
 })
}
export function relations(records,customA='',customB=''){
 const A=new Map(),B=new Map(),pairs=new Map()
 function append(m,k,r){if(!m.has(k))m.set(k,[]);m.get(k).push(r)}
 for(const {r,title,a,b} of records){
  const aa=customA?(title.includes(lower(customA))?[customA]:[]):a
  const bb=customB?(title.includes(lower(customB))?[customB]:[]):b
  for(const x of aa){
   append(A,x,r)
   for(const y of bb)append(pairs,x+'|'+y,r)
  }
  for(const y of bb)append(B,y,r)
 }
 const edges=[]
 for(const [x,aa] of A)for(const [y,bb] of B){
  const exp=aa.length*bb.length/records.length,rows=pairs.get(x+'|'+y)||[]
  edges.push({x,y,na:aa.length,nb:bb.length,exp,n:rows.length,ratio:rows.length/exp,rows})
 }
 return {A,B,edges:edges.sort((a,b)=>b.n-a.n||b.exp-a.exp)}
}
// One paper mentions only the material, the other only the property.
export function bridges({A,B},edge){
 if(!edge)return []
 const material=new Map(A.get(edge.x).map(r=>[r.id,r]))
 const property=new Map(B.get(edge.y).map(r=>[r.id,r]))
 for(const r of edge.rows){material.delete(r.id);property.delete(r.id)}
 const links=new Map()
 for(const [from,to] of [[material,property],[property,material]]){
  for(const paper of from.values())for(const [id,score] of paper.related){
   if(!to.has(id)||score<=0)continue
   const [a,b]=from===material?[paper,to.get(id)]:[to.get(id),paper]
   links.set(a.id+'|'+b.id,{a,b,score})
  }
 }
 return [...links.values()].sort((a,b)=>b.score-a.score)
}
export function estimate(values){
 // Fit only the last three observed shares; backtest without future observations.
 function next(a){
  const [x,y,z]=a.slice(-3)
  return Math.min(100,Math.max(0,(x+y+z)/3+z-x))
 }
 const errors=[],naive=[]
 for(let i=3;i<values.length;i++){
  errors.push(Math.abs(values[i]-next(values.slice(0,i))))
  naive.push(Math.abs(values[i]-values[i-1]))
 }
 const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
 return {prediction:next(values),mae:mean(errors),baseline:mean(naive)}
}
export function momentum(records,windows,custom=''){
 const total=windows.map(()=>0),counts=new Map()
 if(custom)counts.set(custom,windows.map(()=>0))
 for(const {r,title,terms} of records){
  const i=windows.indexOf(r.window)
  total[i]++
  for(const key of custom?(title.includes(lower(custom))?[custom]:[]):terms){
   if(!counts.has(key))counts.set(key,windows.map(()=>0))
   counts.get(key)[i]++
  }
 }
 const sum=a=>a.reduce((x,y)=>x+y,0)
 if(total.some(n=>!n)||windows.length!==6)return []
 return [...counts].map(([key,n])=>{
  const share=n.map((v,i)=>100*v/total[i])
  const change=100*(sum(n.slice(3))/sum(total.slice(3))-sum(n.slice(0,3))/sum(total.slice(0,3)))
  return {key,n,total,share,count:sum(n),change,...estimate(share)}
 }).sort((a,b)=>b.change-a.change)
}
export function heat(rows,windows,primary){
 const bins=new Map()
 for(const r of rows){
  for(const k of primary?[r.category]:r.tags.filter(t=>t.startsWith('cond-mat.'))){
   if(!bins.has(k))bins.set(k,windows.map(()=>0))
   bins.get(k)[windows.indexOf(r.window)]++
  }
 }
 return [...bins].sort((a,b)=>b[1].reduce((x,y)=>x+y,0)-a[1].reduce((x,y)=>x+y,0))
}
export function matchMaterials(papers,database){
 const byFormula=new Map()
 for(const d of database){
  const key=d.formula
  if(key.length<3||!/^[A-Za-z0-9]+$/.test(key))continue
  if(!byFormula.has(key))byFormula.set(key,{key,items:[],ids:new Set()})
  byFormula.get(key).items.push(d)
 }
 for(const p of papers){
  const words=p.title.normalize('NFKC').replace(/[_${}]/g,'').split(/[^a-zA-Z0-9]/)
  for(const word of words)byFormula.get(word)?.ids.add(p.id)
 }
 return [...byFormula.values()].filter(v=>v.ids.size).sort((a,b)=>b.ids.size-a.ids.size)
}
