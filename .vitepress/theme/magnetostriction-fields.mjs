// Classify the magnetostriction / magnetoelastic protocol, not the magnetometer.
export function sampleForm(r){
 if(r.type.includes('計算'))return '計算'
 if(r.specimen?.startsWith('薄膜'))return '薄膜'
 if(r.specimen?.startsWith('バルク')||r.ref===14||r.specimen==='焼結体')return 'バルク'
 if(['薄帯','板材','粉末'].includes(r.specimen))return r.specimen
 return '未確認'
}
export function measurement(r){
 const m=r.method||''
 if(r.type.includes('計算')||r.type==='集録値')return r.type
 if(m.includes('片持ち梁'))return 'カンチレバー法'
 if(m.includes('ひずみゲージ'))return 'ひずみゲージ法'
 if(m.includes('FMR'))return 'ひずみ印加 FMR'
 if(m.includes('小角回転'))return '磁化の小角回転法'
 if(m.includes('X 線回折'))return 'X 線回折'
 return '未確認'
}
export function matchesProtocol(r,form,protocol){
 return (!form||sampleForm(r)===form)&&(!protocol||measurement(r)===protocol)
}
// Use individual reports here. Training separately uses composition medians.
export function protocolSummary(rows,key){
 const groups=new Map()
 for(const r of rows){
  if(r.type!=='実験'||!Number.isFinite(r[key]))continue
  const label=sampleForm(r)+'・'+measurement(r)
  if(!groups.has(label))groups.set(label,{label,refs:new Set(),values:[]})
  const g=groups.get(label)
  g.values.push(r[key])
  g.refs.add(r.ref)
 }
 return [...groups.values()].map(({label,refs,values})=>{
  values.sort((a,b)=>a-b)
  const n=values.length
  const median=(values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2
  return {label,refs:refs.size,n,min:values[0],median,max:values[n-1]}
 }).sort((a,b)=>b.n-a.n)
}
export const properties={
 l100:['λ₁₀₀','ppm'],l111:['λ₁₁₁','ppm'],b1:['B₁','MPa'],b2:['B₂','MPa'],
 c11:['C₁₁','GPa'],c12:['C₁₂','GPa'],c44:['C₄₄','GPa'],diff:['C₁₁ − C₁₂','GPa'],
 ls:['λs','ppm'],parallel:['λ∥','ppm'],deltaL:['λ∥ − λ⊥（原報値）','ppm'],
 filmLambda:['λ（薄膜）','ppm'],maximum:['λmax','ppm'],strain:['磁歪ひずみ','ppm'],
 ms:['Ms','kA/m'],massMs:['質量基準 Ms','emu/g'],js:['μ₀Ms','T'],moment:['全磁気モーメント','μB'],
 b11:['B₁₁','MPa'],assumed11:['仮定 C₁₁','GPa'],assumed12:['仮定 C₁₂','GPa']
}

// Each coefficient has a dedicated column. Symmetry and convention remain
// attached to each row, including the non-cubic MAELAS coefficients.
export function tableFor(records,sources,rows=records){
 const keys=Object.keys(properties)
 const tensorKeys=[...new Set(records.flatMap(r=>Object.entries(r.tensor??{}).flatMap(
  ([kind,terms])=>Object.keys(terms).map(k=>kind+'['+k+']')
 )))]
 const header=['formula','family','type','condition','specimen','sample_form','magnetostriction_method','temperature_K_or_label','field','growth','method',
  ...keys.map(k=>k+'_'+properties[k][1]),...tensorKeys,'matrix_only','figure_estimate','approx_composition',
  'spontaneous','original_3lambda_over_2_ppm','conversion','ref','location','citation','doi','fulltext_or_source_url']
 const values=rows.map(r=>{
  const terms=new Map()
  for(const [kind,components] of Object.entries(r.tensor??{})){
   for(const [k,v] of Object.entries(components))terms.set(kind+'['+k+']',v)
  }
  const [citation,url]=sources[r.ref-1]
  return [r.formula,r.family,r.type,r.condition,r.specimen,sampleForm(r),measurement(r),r.temp,r.field,r.growth,r.method,
   ...keys.map(k=>r[k]),...tensorKeys.map(k=>terms.get(k)),!!r.matrixOnly,!!r.approx,!!r.compositionApprox,
   !!r.spontaneous,r.raw,r.conversion,r.ref,r.locator,citation,r.doi??(url.startsWith('https://doi.org/')?url.slice(16):''),r.location||url]
 })
 return {header,values}
}
