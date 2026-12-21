import {mpTables,mpLabel,layerTables} from './mp-tables.mjs'
export const catalog={
 ...Object.fromEntries(Object.entries(mpTables).map(([key,s])=>[key,s.name+'（'+mpLabel+'）'])),
 ...Object.fromEntries(Object.entries(layerTables).map(([key,[title]])=>[key,title+'のバンドギャップ'])),
 magnetostriction:'立方晶の磁歪定数 λ₁₀₀（第一原理計算）',
 supercon:'超伝導転移温度（原論文確認済み）',
 superconMatched:'超伝導転移温度（UCI・Lee 一致）',
 xafs:'実測XAFS（Ti・S・Fe K端）',steel:'鋼の引張強さ',composites:'Fe/MgO の保磁力',core:'磁心の鉄損',magnets:'永久磁石の磁気分極',
 heusler:'ホイスラー合金の磁気モーメント',ribbons:'軟磁性薄帯の透磁率',process:'鋼の組成と引張強さ（論文）',
 elastic:'無機結晶の弾性率（de Jong 2015）',dielectric:'比誘電率（Petousis 配布版 v2）',thermoelectric:'熱電材料の zT',glass:'三元合金の非晶質形成',
 glassmd:'金属ガラスの局所構造',coatings:'被覆材別の鉄損',xanes:'Fe K端の標準試料',mn:'Mn K端の標準試料',
 transport:'EuIn₂As₂ の抵抗率',phase:'二元系状態図の不変反応',papers:'論文の特徴語',trends:'研究動向の年別比較'
}
const settings={
 ...Object.fromEntries(Object.entries(mpTables).map(([key,s])=>[key,[s.target,/^(density_g_cm3|volume_per_atom_A3|elements_n|nsites|gap_eV|formation_eV_atom)$/,'formula']])),
 jarvis2d:['gap_eV',/^(nsites|formation_eV_atom|moment_muB_cell)$/,'formula'],
 mc2d:['gap_eV',/^(elements_n|nsites|binding_rVV10_meV_A2)$/,'formula'],
 magnetostriction:['lambda100_ppm',/^(?!formula$)/,'formula'],
 property:['property_value',/^MagpieData mean /,'formula'],
 superconMatched:['Tc_K',/^MagpieData mean /,'formula'],
 supercon:['Tc_K',/^MagpieData mean /,'formula'],
 xafs:['K_reference_eV',/^mu_/],steel:['UTS_MPa',/_wt_pct$/,'formula'],
 composites:['Hc_measured_A_m',/^(MgO_nm|pressure_MPa|T_C|time_min|air|nitrogen)$/],
 core:['loss_kW_m3',/^(frequency_kHz|B_mT|T_C|Hdc_A_m|triangular|trapezoidal|材種_)/],
 magnets:['J_T',/^(V_A3_atom|elements_n|Fe|Co|Ni|rare_earth|E_hull_meV_atom)$/,'formula'],
 heusler:['moment_muB',/^(Nv|formation_eV_atom|full|inverse)$/,'formula'],
 ribbons:['mu_real',/^(frequency_Hz|thickness_um)$/,'file'],
 process:['UTS_MPa',/^(C|Mn|Si)_wt_pct$/,'paper_doi'],
 elastic:['K_VRH_GPa',/^(nsites|volume_per_atom_A3|cell_volume_A3)$/,'formula'],
 dielectric:['epsilon_static',/^(gap_eV|elements_n|atoms_n)$/,'formula'],
 thermoelectric:['zT',/^(T_K|elements_n|atoms_n|contains_Te|contains_Bi|contains_Sb)$/,'formula'],
 glass:['AM',/_at_pct$/,'system'],glassmd:['icosahedra',/^(cooling|temperature_K|frame|mean_CN)$/],
 coatings:['frequency_kHz',/^loss_/],xanes:['edge_eV',/^mu_/],transport:['resistivity_uOhm_cm',/^(field_T|measured_temperature_K)$/],
 phase:['T_K',/^x_/,'system'],papers:['categories_n',/^word_/],trends:['year',/_pct$/]
}
export const numberValue=v=>typeof v==='number'?v:typeof v==='string'&&/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(v.trim())?Number(v):NaN
const skip=/^(?:id|row|source_row|line|sample_index|experiment_id|measurement_id|state_id|index|space_group|cluster|region_id|.*_id|.*_LOO_.*|.*prediction.*|.*predicted.*|tsne_.*|UMAP\d+|PC\d+|yield_ratio|SHAP_.*|ml_.*)$/i
export function describe({key,header,rows}){
 const numeric=[]
 header.forEach((h,i)=>{
  let count=0,first,variable=false
  for(const r of rows){
   const v=numberValue(r[i]);if(!Number.isFinite(v))continue
   if(count===0)first=v
   else if(v!==first)variable=true
   count++
  }
  if(count&&variable)numeric.push({i,h,count,skip:skip.test(h)})
 })
 const standard=['descriptor','magnetostriction'].includes(key)?[header[1],/^(?!formula$)/,'formula']:
  header.includes('icosahedral')?['icosahedral',/^(CN|n3|n4|n5|n6)$/]:
  settings[key]||Object.values(settings).find(([y])=>header.includes(y))
 const [property,regex,g]=standard||[]
 const choices=numeric.filter(c=>!c.skip)
 const target=choices.find(c=>c.h===property)?.i??(key==='descriptor'||key==='magnetostriction'?-1:key==='process'?choices.find(c=>c.i===4)?.i:undefined)??(key==='glass'?-1:choices.at(-1)?.i??-1)
 const eligible=choices.filter(c=>c.i!==target)
 const preferred=eligible.filter(c=>regex?.test(c.h))
 const features=(preferred.length?preferred:eligible.filter(c=>c.count>=rows.length*.7).slice(0,32)).map(c=>c.i)
 const col=header.indexOf(g)
 return {numeric,target,features,group:col>=0&&new Set(rows.map(r=>r[col])).size>=4?col:-1}
}
export function processTable(rows,property){
 const els=['C','Si','Mn','Cr','Ni','Mo','V','Ti','Nb']
 return [['measurement_id','designation','paper_doi','temperature_C',property,...els.map(e=>e+'_wt_pct')],rows.map(r=>{
  const composition=Object.fromEntries(r[12].split(';').map(s=>s.trim().split(/\s+/)).filter(p=>p.length===2))
  return [r[0],r[10],r[18],r[15],r[2],...els.map(e=>composition[e])]
 }),'組成は数値が明記された元素だけを抽出し、未記載を欠測として扱います。']
}
export function prepare(table,cols,target,group){
 const X=[],y=[],ids=[],groups=[]
 for(let j=0;j<table.rows.length;j++){
  const row=table.rows[j],features=cols.map(i=>numberValue(row[i]))
  const v=target===-1?0:numberValue(row[target])
  if(!features.every(Number.isFinite)||!Number.isFinite(v))continue
  const key=group===-2?j:group===-1?features.join('|'):String(row[group]??'').trim()
  if(key==='')continue
  X.push(features);y.push(v);ids.push(j);groups.push(key)
 }
 return {X,y,ids,groups}
}
export async function preset(name,get){
 if(Object.hasOwn(mpTables,name)){
  const spec=mpTables[name]
  return {key:name,...await get(spec.file),note:spec.note}
 }
 if(Object.hasOwn(layerTables,name)){
  const rows=await get(name)
  return {key:name,header:layerTables[name].slice(1),rows,note:name==='mc2d'?'結合エネルギーは単位面積あたり、ギャップはPBEです。':'剥離エネルギーは原子あたり、標準のギャップはoptB88-vdWです。'}
 }
 const key=name==='mn'?'xanes':name
 if(key==='magnetostriction'){
  const [{records},{dataset},table]=await Promise.all([import('./magnetostriction-public.mjs'),import('./magnetostriction.mjs'),get('prop-elements')])
  return dataset(records,table)
 }
 if(key==='superconMatched'){
  const [header,rows]=await get('supercon-matched')
  return {key,header,rows,note:'同じ原子比について UCI・Lee の両資料で転移温度が一つに一致する組成です。原論文の個別確認はしていません。'}
 }
 if(key==='supercon'){
  const [header,rows]=await get('supercon-ml')
  return {key,header,rows,note:'原論文で確認した実験値だけを採用しています。回帰には少数のため、探索用にはデータ選択欄で「超伝導転移温度（UCI・Lee 一致）」を選べます。'}
 }
 const data=await get(key==='trends'?'history':key)
 const pack=(header,rows,note='')=>({key,header,rows,note})
 if(['steel','heusler','dielectric','thermoelectric'].includes(key)){
  const enriched=data.map(r=>{
   if(key==='steel')return r
   if(key==='heusler')return {...r,full:+(r.family==='Full Heusler'),inverse:+(r.family==='Inverse Heusler')}
   const groups=[...r.formula.matchAll(/([A-Z][a-z]?)(\d*\.?\d*)/g)]
   const obj={...r,elements_n:new Set(groups.map(m=>m[1])).size,atoms_n:/^(?:[A-Z][a-z]?(?:\d*\.?\d*)?)+$/.test(r.formula)?groups.reduce((s,m)=>s+Number(m[2]||1),0):null}
   if(key==='thermoelectric')for(const el of ['Te','Bi','Sb'])obj['contains_'+el]=+groups.some(m=>m[1]===el)
   return obj
  })
  const h=Object.keys(enriched[0])
  return pack(h,enriched.map(r=>h.map(k=>r[k])),key==='thermoelectric'?'zT の定義に使う輸送係数は初期選択から除外しています。':'')
 }
 if(key==='elastic')return pack(['material_id','formula','nsites','cell_volume_A3','volume_per_atom_A3','K_VRH_GPa','G_VRH_GPa','young_modulus_GPa','poisson_ratio','elastic_anisotropy'],data.records.map(r=>[r.material_id,r.formula,r.nsites,r.volume,r.volume_per_atom,r.K_VRH,r.G_VRH,r.young_modulus,r.poisson_ratio,r.elastic_anisotropy]))
 if(key==='composites')return pack(['row','MgO_nm','pressure_MPa','T_C','time_min','atmosphere','density_g_cm3','Hc_measured_A_m','resonance_kHz','mu_DC','mu_3kHz','air','nitrogen'],data.map(r=>[...r,+(r[5]==='Air'),+(r[5]==='Nitrogen')]))
 if(key==='ribbons')return pack(['material','thickness_um','Jp_mT','frequency_Hz','mu_real','mu_imag','loss_J_m3','file','line'],data)
 if(key==='magnets')return pack(['entry','formula','J_T','K_ac_MJ_m3','E_hull_meV_atom','K_da_MJ_m3','kappa','moment_muB_atom','system','elements','V_A3_atom','easy_axis','elements_n','Fe','Co','Ni','rare_earth'],data.map(r=>[...r.slice(0,12),r[9].length,...['Fe','Co','Ni'].map(e=>+r[9].includes(e)),+r[9].some(e=>'Sc Y La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu'.split(' ').includes(e))]))
 if(key==='glassmd')return pack(['source','cooling','temperature_K','frame','mean_CN','icosahedra'],data.map(r=>[...r.slice(0,4),r[5],r[6]]),'各行は2,000原子の配置1件です。')
 if(key==='transport')return pack(['temperature_K','field_T','resistivity_uOhm_cm','channel','measured_temperature_K','source_row'],data.filter(r=>r[3]===1),'実測の ch 1 のみ。チャンネル間の混合を防ぎます。')
 if(key==='process'){
  return pack(...processTable(data.filter(r=>r[1]==='UTS'&&r[3]==='MPa'&&r[5]==='measured_this_work'),'UTS_MPa'))
 }
 if(key==='glass'){
  const rows=data.filter(r=>r[4]==='ok'),els=[...new Set(rows.flatMap(r=>r[5].split('-')))].sort()
  return pack(['row','formula','phase','system','AM',...els.map(e=>e+'_at_pct')],rows.map(r=>{
   const order=r[5].split('-')
   return [r[0],r[1],r[2],r[5],+(r[2]==='AM'),...els.map(e=>r[6][order.indexOf(e)]??0)]
  }),'組成を確認できた試料。完全非晶質 AM を1、その他を0とした指標です。')
 }
 if(key==='xafs'){
  const grid=Array.from({length:99},(_,i)=>i*.5-1)
  const rows=data.map(([el,id,peak,x,y,file])=>{
   const ref={Ti:4966,S:2472,Fe:7112}[el]
   const mu=grid.map(delta=>{
    const value=ref+delta
    const j=x.findIndex(v=>v>=value)
    if(j<0||value<x[0])throw Error('測定範囲外です。')
    return j===0?y[0]:y[j-1]+(y[j]-y[j-1])*(value-x[j-1])/(x[j]-x[j-1])
   })
   return [id,el,file,ref,...mu]
  })
  return {...pack(['scan','element','source_file','K_reference_eV',...grid.map(v=>'mu_'+v)],rows,'吸収端近傍（XANES）の実測値です。次元削減には各元素の基準から −1 ～ +48 eV を 0.5 eV 刻みで線形補間した99点を使います。初期の色は元素別の基準値で、各試料の吸収端の実測値ではありません。'),spectra:data}
 }
 if(key==='xanes'){
  const rows=data.filter(r=>r[0]===(name==='mn'?'Mn':'Fe'))
  return pack(['scan','standard','edge_eV',...rows[0][4].map((_,i)=>'mu_'+(rows[0][3]+i*.5))],rows.map(r=>{
   const y=r[4],d=y.slice(1,-1).map((_,i)=>y[i+2]-y[i])
   return [r[2],r[1],r[3]+.5*(1+d.indexOf(Math.max(...d))),...y]
  }),'1行が1測定。色は規格化スペクトルの中央差分が最大のエネルギーです。スペクトルから算出した量のため回帰評価には不向きです。')
 }
 if(key==='coatings'){
  const series=data.filter(r=>r[0]==='e')
  return pack(['frequency_kHz',...series.map(r=>'loss_'+r[1])],series[0][2].map(([x],i)=>[x,...series.map(r=>r[2][i][1])]),'20 mTの周波数掃引。各試料の鉄損（kW/m³）を比較します。')
 }
 if(key==='trends'){
  const words=[...new Set(data.map(r=>r[1]))].filter(k=>k!=='all')
  return pack(['year',...words.map(w=>w+'_pct')],data.filter(r=>r[1]==='all').map(([year,,n])=>[year,...words.map(w=>100*data.find(r=>r[0]===year&&r[1]===w)[2]/n)]),'各年の物性分野に占める投稿割合です。')
 }
 if(key==='papers'){
  const counts=new Map()
  for(const r of data)for(const w of r.words)counts.set(w,(counts.get(w)||0)+1)
  const words=[...counts.keys()].sort((a,b)=>counts.get(b)-counts.get(a)).slice(0,80)
  return pack(['id','title','categories_n',...words.map(w=>'word_'+w)],data.map(r=>[r.id,r.title,r.tags.length,...words.map(w=>+r.words.includes(w))]),'各論文の特徴語のうち頻出80語の有無を表にしています。色は分類の数です。')
 }
 if(key==='phase'){
  const rows=[]
  for(const i of new Set(data.map(r=>r.bucket))){
   for(const r of await get('phase-'+i))for(const p of r.invariants){
    const xs=p.points.map(a=>a.x).filter(Number.isFinite).sort((a,b)=>a-b)
    if(xs.length===3)rows.push([r.tdb,r.elements.join('-'),p.T,...xs])
   }
  }
  return pack(['assessment','system','T_K','x_min','x_mid','x_max'],rows,'三相の組成が揃った不変反応。第2元素のモル分率を小さい順に並べています。')
 }
 if(key==='core'){
  const rows=[],materials=[...new Set(data.map(r=>r[0]))]
  let seed=42,count=0
  for(const [m,w,path] of data)for(const r of await get(path)){
   count++
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const i=count<=100000?count-1:Math.floor(seed/4294967296*count)
   if(i<100000)rows[i]=[m,w,...r.slice(0,6),+(w==='triangular'),+(w==='trapezoidal'),...materials.map(s=>+(s===m))]
  }
  return pack(['material','wave','source_row','frequency_kHz','B_mT','T_C','Hdc_A_m','loss_kW_m3','triangular','trapezoidal',...materials.map(m=>'材種_'+m)],rows,count.toLocaleString()+'件全体から固定乱数で10万件を抽出。各材種と波形の有無を0・1で示します。')
 }
 throw Error('データの種類を確認してください。')
}
