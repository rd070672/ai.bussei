export const catalog={
 moment:['磁気モーメント','μB/原子','hh nm jm jm25 jm2d dx','ホイスラー合金の式単位と JARVIS・DXMag の計算セルを原子数で割りました。セル全体の正味の値は、反強磁性体の局所モーメントを表しません。'],
 gap:['バンドギャップ','eV','mp jg mb eg dp jg25 mb25 hs25 jg2d mb2d hs2d mc2 mxpbe mxpbe0','計算法ごとの系統差があります。0 eV を含みます。計算による空間群（MP）は許容差 0.01 Å の再判定です。'],
 ps:['自発分極','μC/cm²','sm','非極性相から極性相への分極変化の大きさ。滑らかな計算経路が得られた候補で、スイッチングの実証は別途必要です。'],
 mae:['磁気異方性','MJ/m³','nk nd','正なら c 軸（a−c）または a 軸（d−a）のエネルギーが低くなります。比較時は軸の組をそろえてください。'],
 tc:['キュリー温度','K','ck dF dA','論文からの自動抽出候補。Curie の明記、組成、単位、数値を確認できる行を抽出。強誘電転移や抽出誤りを含み得ます。各 DOI で確認してください。'],
 mce:['磁気熱量効果','J/(kg·K)','la','磁気エントロピー変化の最大絶対値。磁場をそろえて比較してください。組成は公称組成列から復元し H と D は H にまとめました。'],
 hall:['異常ホール伝導度','S/cm','ah','異常ホールベクトルの大きさ |h|。符号付きの σxy とは異なります。収束指標も CSV に含めます。'],
 piezo:['圧電特性','C/m²','pz jp','最大縦圧電応答とテンソルの最大成分を出典別に収録。方向の定義が異なるため、同一指標の比較には出典を指定してください。'],
 thermal:['熱伝導率','W/(m·K)','th uc','測定条件が分かる場合は各点と CSV に表示します。温度と試料形態に注意してください。'],
 ion:['イオン伝導率','S/cm','ob','リチウム固体電解質。検出限界のみの試料は定量解析から除外しています。対数軸で低伝導領域を比較できます。']
}
const mm='https://hackingmaterials.lbl.gov/matminer/dataset_summary.html#'
const jar='https://doi.org/10.6084/m9.figshare.6815699'
const dx='https://www.nims.go.jp/group/spintheory/database/'
const nm='10.5281/zenodo.17399362'
const newBulk='10.6084/m9.figshare.6815699.v11'
const sheet='10.6084/m9.figshare.6815705.v8'
const mxgap='10.5281/zenodo.14858916'
const jarEntry=(label,doi)=>[label,doi,'K. Choudhary','structure_hash']
export const db={
 jm25:jarEntry('JARVIS 3D 追加分',newBulk),
 jm2d:jarEntry('JARVIS 単層',sheet),
 jg25:jarEntry('3D optB88 追加分',newBulk),
 mb25:jarEntry('3D mBJ 追加分',newBulk),
 hs25:jarEntry('3D HSE',newBulk),
 jg2d:jarEntry('単層 optB88',sheet),
 mb2d:jarEntry('単層 mBJ',sheet),
 hs2d:jarEntry('単層 HSE',sheet),
 mc2:['MC2D PBE','10.24435/materialscloud:36-nd','D. Campi et al.'],
 mxpbe:['MXene PBE',mxgap,'D. Ontiveros et al.','termination,n'],
 mxpbe0:['MXene PBE0',mxgap,'D. Ontiveros et al.','termination,n'],
 dx:['DXMag',dx,'E. Xiao & T. Tadano · NIMS 2026-09-16','configuration_hash,hull_eV_atom'],
 dA:['DXMag ASA',dx,'E. Xiao & T. Tadano · NIMS 2026-09-16','configuration_hash'],
 dF:['DXMag FULL',dx,'E. Xiao & T. Tadano · NIMS 2026-09-16','configuration_hash'],
 hh:['ホイスラー合金','10.6084/m9.figshare.7250429.v1','Hacking Materials / Citrine','spin_polarization_pct,Ms_emu_cm3,Eform_eV_atom'],
 nm:['NovoMag',nm,'W. Xia et al.'],
 jm:['JARVIS 3D 2022',jar,'K. Choudhary et al.','structure_hash'],
 nk:['NovoMag a−c',nm,'W. Xia et al.','J_T,hull_meV_atom,K_da'],
 nd:['NovoMag d−a',nm,'W. Xia et al.','J_T,hull_meV_atom,K_ac'],
 mp:['Matbench PBE','10.1038/s41524-020-00406-3','A. Dunn et al. · matbench_mp_gap','structure_hash'],
 jg:['3D optB88 2022',jar,'K. Choudhary et al.','structure_hash'],
 mb:['3D mBJ 2022',jar,'K. Choudhary et al.','structure_hash'],
 eg:['実験値',mm+'expt-gap','matminer · expt_gap'],
 dp:['二重ペロブスカイト',mm+'double-perovskites-gap','matminer · double_perovskites_gap'],
 sm:['強誘電体候補','10.1038/s41597-020-0407-9','T. Smidt et al. · smooth paths','gap_eV,energy_difference'],
 ck:['文献抽出','10.6084/m9.figshare.29559686.v2','C. Kelly et al.','extraction_confidence'],
 la:['La(Fe,Si)₁₃','10.48505/nims.4909','A. Bolyachkin & S. A. Krishnaswamy','hysteresis_K,field_T,Ttr_K,method,anneal_h,anneal_K'],
 ah:['ホール効果','10.1038/s41524-023-01113-5','High-throughput study of the anomalous Hall effect · Supplementary Data','gamma_convergence,k_convergence'],
 pz:['MP 最大縦応答','10.1038/sdata.2015.53','M. de Jong et al. · piezoelectric_tensor'],
 jp:['JARVIS 最大成分',jar,'K. Choudhary et al.','structure_hash'],
 th:['Citrine',mm+'citrine-thermal-conductivity','Citrine · thermal conductivity'],
 uc:['UCSB','10.6084/m9.figshare.14746212.v1','UCSB · thermoelectrics'],
 ob:['OBELiX','10.1039/D5DD00441A','OBELiX · solid-state electrolytes']
}
export function pairedIds(a,b){
 return [['jg','mb','jg25','mb25','hs25'],['jg2d','mb2d','hs2d'],['mxpbe','mxpbe0'],['dA','dF'],['nd','nk']]
  .some(group=>group.includes(a)&&group.includes(b))
}
export function credit(k){
 if(![newBulk,sheet,mxgap,'10.24435/materialscloud:36-nd'].includes(db[k][1]))return ''
 const action=k.startsWith('jm')?'absolute cell moment divided by atom count':'gap selection and formula normalization'
 return db[k][2]+' · https://creativecommons.org/licenses/by/4.0/ · Bussei Data & AI: '+action
}
export const url=k=>db[k][1].startsWith('10.')?'https://doi.org/'+db[k][1]:db[k][1]
export const kind=k=>k==='ck'?'文献抽出':['la','ob','th','uc','eg'].includes(k)?'実験':'計算'
export const elements=c=>c.match(/[A-Z][a-z]?/g)
export const rare=c=>elements(c).some(x=>'Sc Y La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu'.split(' ').includes(x))
export function family(c,key){
 const e=elements(c),has=x=>x.split(' ').some(v=>e.includes(v))
 if(key==='mce')return has('H')?'水素添加':has('C N B')?'C・N・B添加':has('Ce Pr Nd')?'Laサイト置換':has('Co Mn')?'Co・Mn添加':'その他'
 if(['moment','mae','tc','hall'].includes(key))return rare(c)?'希土類系':has('Fe')?'Fe系':has('Co')?'Co系':has('Mn')?'Mn系':has('Ni')?'Ni系':has('Cr')?'Cr系':'その他'
 return has('O')?'酸素含有':has('N')?'窒素含有':has('S')?'硫黄含有':has('Se Te')?'Se・Te系':has('F Cl Br I')?'ハロゲン系':has('Si Ge')?'Si・Ge系':'その他'
}
export const colors=['#dc6414','#00847b','#4a72d3','#a957a1','#a48416','#1393b9','#818793']
export const searches={
 magnet:['希土類フリー永久磁石','mae','磁気分極 J（T）','|K a−c|（MJ/m³）','凸包距離も最小化します。Sc・Y・ランタノイドを含む候補を除外。正負は元の行で確認できます。'],
 polar:['強誘電体','ps','バンドギャップ（eV）','分極（μC/cm²）','同じ計算経路の分極とギャップを最大化します。'],
 cooling:['磁気冷凍材料','mce','熱履歴幅（K）','|ΔSₘ|max（J/kg·K）','同じ試料の熱履歴幅を小さく、エントロピー変化を大きくします。磁場ごとに比較します。'],
 spin:['スピントロニクス','hall','|スピン分極率|（%）','|h|（S/cm）','異なる計算を組成で照合した仮説候補です。構造・原子配置・磁気状態の同一性は未確認です。両物性を同一相で再計算してください。']
}
export function frontier(a,down=false){
 const ordered=a.map((p,i)=>[down?-p[0]:p[0],p[1],p[2]??0,i]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]||a[2]-b[2])
 const best=[]
 for(const [x,y,z,i] of ordered){
  if(best.some(([X,Y,Z])=>Y>=y&&Z<=z&&(X>x||Y>y||Z<z)))continue
  best.push([x,y,z,i])
 }
 return new Set(best.map(v=>v[3]))
}
