export const labels={
 Nv:'価電子数（式単位あたり）',moment_muB:'磁気モーメント（μB / f.u.）',
 polarization_pct:'スピン分極率（%）',formation_eV_atom:'形成エネルギー（eV/atom）',Ms_emu_cm3:'飽和磁化（emu/cm³）',
 UTS_MPa:'引張強さ（MPa）',yield_MPa:'降伏強さ（MPa）',elongation_pct:'破断伸び（%）',yield_ratio:'降伏比',
 C_wt_pct:'C（質量%）',Ni_wt_pct:'Ni（質量%）',
 T_K:'温度（K）',zT:'無次元性能指数 zT',S_uV_K:'ゼーベック係数（μV/K）',
 PF_W_mK2:'出力因子（W m⁻¹ K⁻²）',k_W_mK:'熱伝導率（W m⁻¹ K⁻¹）',sigma_S_cm:'電気伝導率（S/cm）',
 gap_eV:'バンドギャップ（eV）',epsilon_static:'静的比誘電率',epsilon_electronic:'電子成分',epsilon_ionic:'イオン成分',n:'屈折率'
}
export const specs={
 heusler:{
  method:'第一原理計算',example:'Co2MnSi',filter:'合金の種類',
  group:r=>({'Full Heusler':'フル','Half Heusler':'ハーフ','Inverse Heusler':'逆ホイスラー'})[r.family],
  views:[
   ['価電子数と磁気モーメント','Nv','moment_muB','破線はハーフメタルを仮定したスレーター・ポーリング則の正の枝です。線上にあることだけではハーフメタルと判定できません。'],
   ['スピン分極率と形成エネルギー','formation_eV_atom','polarization_pct','負の形成エネルギーは、競合相への分解に対する安定性を保証しません。'],
   ['磁気モーメントと飽和磁化','moment_muB','Ms_emu_cm3','式単位あたりの磁気モーメントが同じでも、単位体積あたりの磁化は結晶の体積に依存します。']
  ],processing:'Scalar fields, excluding 72 incomplete triclinic records'
 },
 steel:{
  method:'実験値',example:'N Ti',filter:'炭素量（質量%）',
  group:r=>r.C_wt_pct<0.05?'0.05 未満':r.C_wt_pct<0.2?'0.05 以上 0.2 未満':'0.2 以上',
  views:[
   ['強度と延性','elongation_pct','UTS_MPa','輪郭を結んだ点は、表示範囲で引張強さと伸びを同時に上回る鋼がないパレート最適な試料です。線は試料間の補間を意味しません。'],
   ['引張強さと降伏強さ','UTS_MPa','yield_MPa','降伏強さを引張強さで割った値が降伏比です。熱処理や加工条件の影響も受けます。'],
   ['炭素量と降伏強さ','C_wt_pct','yield_MPa','炭素量は質量百分率です。合金元素や熱処理の違いも含まれるため、炭素だけの効果を表す図ではありません。']
  ],processing:'Yield ratio = yield strength / UTS, composition in mass percent'
 },
 thermoelectric:{
  method:'実験データ',example:'Te',filter:'ゼーベック係数',
  group:r=>r.S_uV_K>0?'正':r.S_uV_K<0?'負':'ゼロ',
  views:[
   ['温度と性能指数','T_K','zT','同じ組成でも試料や出典が異なります。点を選び「同じ組成」を押すと温度ごとの報告値を比較できます。'],
   ['ゼーベック係数と出力因子','S_uV_K','PF_W_mK2','出力因子は S²σ です。温度をそろえて、ゼーベック係数 S と電気伝導率 σ の組み合わせを比べます。'],
   ['熱伝導率と性能指数','k_W_mK','zT','zT = S²σT / κ です。温度と出力因子が同じなら、熱伝導率 κ が低いほど zT は大きくなります。']
  ],processing:'UCSB scalar fields, original reported values, filtered by availability'
 },
 dielectric:{
  method:'第一原理計算',example:'SiO2',filter:'元素の組み合わせ',
  group:r=>/O(?![a-z])/.test(r.formula)?'酸素を含む':/(F|Cl|Br|I)(?![a-z])/.test(r.formula)?'酸素を含まずハロゲンを含む':'その他',
  views:[
   ['バンドギャップと比誘電率','gap_eV','epsilon_static','静的比誘電率を電子とイオンの寄与に分けて表示します。同じ組成でも結晶構造によって値が異なります。'],
   ['電子とイオンの寄与','epsilon_electronic','epsilon_ionic','イオン成分は静的比誘電率から電子成分を引いた値です。選択した結晶の内訳を棒グラフで確認できます。'],
   ['バンドギャップと屈折率','gap_eV','n','屈折率は電子成分に対応する計算値です。特定の測定波長で得た実測値とは区別してください。']
  ],processing:'Ionic contribution = poly_total - poly_electronic'
 }
}
export function matches(r,q,key) {
 const terms=q.trim().split(/[\s,、]+/).filter(Boolean)
 if(key==='steel')return terms.every(s=>String(r.row)===s||Object.keys(r).some(k=>k.toLowerCase()===s.toLowerCase()+'_wt_pct'&&r[k]>0))
 return terms.every(s=>{
  if(/^[A-Z][a-z]?$/.test(s))return r.formula.match(/[A-Z][a-z]?/g)?.includes(s)
  return [r.formula,r.material_id,r.structure].some(v=>v?.toLowerCase().includes(s.toLowerCase()))
 })
}
export function pareto(rows){
 let best=-Infinity,elongation
 return [...rows].sort((a,b)=>b.elongation_pct-a.elongation_pct||b.UTS_MPa-a.UTS_MPa)
  .filter(r=>{
   if(r.UTS_MPa===best)return r.elongation_pct===elongation
   if(r.UTS_MPa<best)return false
   best=r.UTS_MPa
   elongation=r.elongation_pct
   return true
  })
}
export function bounds(rows,key){
 const a=rows.map(r=>r[key]),lo=Math.min(...a),hi=Math.max(...a)
 const span=hi-lo||Math.abs(hi)*0.2||1
 const unit=10**Math.floor(Math.log10(span/5))
 const step=[1,1.5,2,2.5,3,4,5,6,8,10].find(v=>v*unit>=span/5)*unit
 const start=Math.floor((lo-0.04*span)/step)*step
 const end=Math.ceil((hi+0.04*span)/step)*step
 return [lo>=0?Math.max(0,start):start,end]
}
export function ticks([a,b]){
 const unit=10**Math.floor(Math.log10((b-a)/5))
 const step=unit*[1,1.5,2,2.5,3,4,5,6,8,10].find(n=>n*unit>=(b-a)/5)
 const first=Math.ceil(a/step-1e-8)*step
 return Array.from({length:Math.floor((b-first)/step+1e-8)+1},(_,i)=>Number((first+i*step).toPrecision(8)))
}
export function usable(row,x,y){
 return Number.isFinite(row[x])&&Number.isFinite(row[y])&&!(y==='zT'&&row.T_K===null)
}
