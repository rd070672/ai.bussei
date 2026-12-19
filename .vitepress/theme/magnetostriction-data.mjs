// Directional constants only. null means unreported, never zero.
import fulltext from './magnetostriction-fulltext.json' with {type:'json'}
import {extend} from './magnetostriction-extra.mjs'
export const sources = [
 ['P. Wu et al., Giant Magnetostriction by Design (2026), Tables I–II, Fig. 5.','https://arxiv.org/abs/2603.26864'],
 ['D. Fritsch & C. Ederer, First-principles calculation of magnetoelastic coefficients and magnetostriction in the spinel ferrites CoFe₂O₄ and NiFe₂O₄ (2012), Tables I–III.','https://arxiv.org/abs/1205.0906'],
 ['P. Nieves et al., MAELAS (2020 preprint), Tables 3–4.','https://arxiv.org/abs/2009.01638'],
 ['A. McClure, H. Li & Y. U. Idzerda, J. Appl. Phys. 107, 09A924 (2010), Table I, bulk.','https://doi.org/10.1063/1.3367971'],
 ['US 2003/0010405 A1 (2003), Tables II–III.','https://patents.google.com/patent/US20030010405A1/en'],
 ['Y. Nakamura et al., J. Magn. Soc. Jpn. 45, 136–141 (2021), abstract and text, x = 0, 5.','https://www.jstage.jst.go.jp/article/msjmag/45/6/45_2111R001/_article'],
 ['C. R. Warren, PhD thesis, UC San Diego (2023), Table 1.1, Ref. 6.','https://escholarship.org/uc/item/0pb6w419'],
 ['V. Polewczyk, Université de Lorraine (2018), Table 2, room temperature.','https://docnum.univ-lorraine.fr/public/DDOC_T_2018_0096_POLEWCZYK.pdf#page=32'],
 ['B. D. Cullity & C. D. Graham, Introduction to Magnetic Materials, 2nd ed., Table 8.1, p. 251.','https://doi.org/10.1002/9780470386323'],
 ['J. Šebesta et al., Higher order magnetoelasticity energy corrections in bcc and fcc systems, Appendix A, Tables A.2–3 (2026, v1).','https://arxiv.org/abs/2601.06691v1']
]
export const records=[]
function add(ref,type,family,condition,formula,l100,l111=null,b1=null,b2=null,c11=null,c12=null,c44=null,diff=null){
 records.push({ref,type,family,condition,formula,l100,l111,b1,b2,c11,c12,c44,
  diff:diff??(c11!=null&&c12!=null?+(c11-c12).toFixed(6):null)})
}
const exp='実験',dft='第一原理計算',bcc='bcc 系',fcc='fcc 系',sp='スピネル',lf='ラーベス相'
// λ001 is equivalent to λ100 by cubic symmetry. Table II's b1 is not a density in MPa.
for(const [y,...values] of [
 ['V',36,57,105,156,113],['Cr',112,184,67,53,92],['Mn',74,79,20,33,32],
 ['Fe',15,20,36,43,45],['Co',-174,-243,-966,-303,-385]
]){
 ;['Al','Ga','Si','Ge','Sn'].forEach((z,i)=>add(1,dft,'ホイスラー系','立方晶モデル・PBE', (y==='Co'?'Co3':'Co2'+y)+z,values[i]))
}
add(1,dft,bcc,'Fe–Ga 比較計算・Fig. 5','Fe7Ga',142)
for(const [formula,rows] of [
 ['NiFe2O4',[
  ['P4₁22 z',-40.1,-9.7,6.6,2.5,248.7,138.8,87.4],
  ['P4₁22 x',-38.6,null,6.4,null,248.7,138.8],
  ['Imma z',-35.9,-3.4,6.1,0.9,252.2,139.5,93.2],
  ['Imma x',-40.3,-7.3,6.7,1.9,251.2,140,87.6],
  ['P−4m2 z',-40,-5.3,6.5,1.4,245.7,137.1,91],
  ['P−4m2 x',-41.3,null,6.9,null,247.3,136.3]
 ]],
 ['CoFe2O4',[
  ['P4₁22 z',-120.1,32.9,18.9,-8.4,240.7,135.9,84.7],
  ['P4₁22 x',-215,null,32.8,null,238.7,136.9],
  ['Imma z',-251.7,40.9,39.7,-11.6,242.5,137.3,94.9],
  ['Imma x',-189.7,48.8,29.2,-12.2,240.8,138.1,83.2],
  ['P−4m2 z',-272.7,52.7,42,-14.6,236.4,133.8,92.3],
  ['P−4m2 x',-199.4,null,30.9,null,236.8,133.6],
  ['P1 z',-196.3,28.8,29.1,-7.6,233.6,134.9,87.7],
  ['P1 x',-160.9,null,24.2,null,234.6,134.4]
 ]]
])for(const [config,...v] of rows)add(2,dft,sp,'立方晶近似・'+config,formula,...v)
add(2,exp,sp,'単結晶・Ref. 33','Ni0.8Fe2.2O4',-36,-4)
add(2,exp,sp,'単結晶・Ref. 34','NiFe2O4',-50.9,-23.8)
add(2,exp,sp,'単結晶・Ref. 35','NiFe2O4',-43,-20.1)
add(2,exp,sp,'単結晶・Ref. 33','Co1.1Fe1.9O4',-250)
add(2,exp,sp,'単結晶・Ref. 33','Co0.8Fe2.2O4',-590,120)
add(3,dft,bcc,'GGA','Fe',25.7,17.2,-5.2,-5.3,288,152,104)
add(3,dft,fcc,'GGA','Ni',-78.4,-46.1,15.5,19.4,298,166,140)
add(3,exp,bcc,'約 0 K・B は換算値','Fe',26,-30,-4.1,10.9,243,138,122)
add(3,exp,fcc,'約 0 K・B は換算値','Ni',-60,-35,9.9,13.9,261,151,132)
add(3,'スピン格子計算',bcc,'SD–MD','Fe',25.9,-30.3,-3.7,10.6,230,134,116)
add(3,'スピン格子計算',fcc,'SD–MD','Ni',-61.9,-35.4,10.4,14.1,264,152,133)
for(const [formula,value,b,c11,c12] of [
 ['Fe',30,-2.88,237,141],['Fe81.3Ga18.7',395,-15.56,195.7,156.3],
 ['Fe75.9Ga24.1',270,-5.02,186.1,167.5],['Fe72.8Ga27.2',350,-4.76,220.8,207.2]
])add(4,exp,bcc,'バルク・(3/2)λ を換算',formula,value*2/3,null,b,null,c11,c12)
add(5,exp,bcc,'室温・表 II, III','Fe83Ga17',207,null,-17,null,null,null,null,56)
add(5,exp,bcc,'室温・表 II','Fe87Ga13',153,-16)
add(5,exp,bcc,'室温・表 II, III','Fe84Al16',86,-2,-8.4,null,null,null,null,65)
add(5,exp,bcc,'室温・表 III・(3/2)λ を換算','Fe96Al4',24,null,-3.2,null,null,null,null,88)
add(5,exp,bcc,'室温・表 II','Fe84.4Cr15.6',51,-6)
add(5,exp,bcc,'室温・表 II','Fe84.4V15.6',43,-10)
add(6,exp,bcc,'VN(001) 上・100 nm 薄膜','Fe70Co30',200,-10)
add(6,exp,bcc,'VN(001) 上・100 nm 薄膜','Fe66.5Co28.5B5',310,20)
for(const [r,a,b] of [
 ['Y',-1.3,-2.25],['Sm',21,-8.45],['Eu',21,1.85],['Gd',0,-3],['Tb',-3.25,12],
 ['Dy',-12.4,-5.8],['Ho',-3.9,-3.3],['Er',2.05,-4.8],['Tm',1.45,-5.1],['Yb',1.5,-4.45]
])add(7,exp,'ガーネット','表 1.1・Ref. 6',r+'3Fe5O12',a,b)
add(8,exp,bcc,'室温・集録値','Fe',24.1,-22.7,-3.43,7.83)
add(8,exp,fcc,'室温・集録値','Ni',-64.5,-28.3,9.38,10)
add(8,exp,lf,'室温・複数文献','TbFe2',100,2460,-12,-370)
add(8,exp,lf,'室温・Terfenol-D・複数文献','Tb0.3Dy0.7Fe2',90,1600,-10.3,-230)
add(9,exp,bcc,'表 8.1','Fe',21,-21)
add(9,exp,fcc,'表 8.1','Ni',-46,-24)
add(9,exp,sp,'表 8.1','Fe3O4',-20,78)
add(10,dft,bcc,'表 A.2, A.3','Fe',null,null,-5.9,-4.9,288,152,104)
add(10,dft,fcc,'表 A.2, A.3','Ni',null,null,14.4,18.5,298,166,140)

extend(records,sources)

// Append stable IDs. Fields with different physical definitions stay separate.
export const firstFullText = sources.length+1
for(const {citation,doi,url,rows} of fulltext){
 const ref=sources.push([citation,url])
 for(const row of rows){
  const {c11,c12}=row
  records.push({ref,doi,...row,approx:false,location:url+(row.anchor?'#'+row.anchor:''),
   diff:c11!=null&&c12!=null?+(c11-c12).toFixed(6):null})
 }
}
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
export function literatureTable(rows=records){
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
