export const source='10.6084/m9.figshare.6815699.v11'
export const recordURL=id=>'https://www.ctcms.nist.gov/~knc6/static/JARVIS-DFT/'+id+'.xml'
export const elasticStatus={
 ok:'整合性確認済み',missing:'未収録',asymmetric:'除外（行列が非対称）',
 nonpositive:'除外（正定値でない）',invalid:'除外（テンソル不備）',inconsistent:'除外（再計算値と不一致）'
}
export const cellValue=(row,key)=>key==='elastic'?elasticStatus[row.elastic]:row[key]
const common={
 formation:'形成エネルギー (eV/atom)',density:'密度 (g/cm³)',
 a:'格子定数 a (Å)',c:'格子定数 c (Å)',ratio:'軸比 c/a',
 bulk:'体積弾性率 Kᵥ (GPa)',shear:'せん断弾性率 Gᵥ (GPa)',
 moment:'総磁気モーメント (μB/cell)'
}
const tmdProps={
 a:common.a,mx:'M–X 距離 (Å)',width:'X–M–X 層厚 (Å)',gap:'ギャップ optB88-vdW (eV)',
 formation:common.formation,exfoliation:'剥離エネルギー (meV/atom)',moment:common.moment
}
const tmd={
 sites:['M','X'],types:['1H','1T'],kindLabel:'構造型',example:'MoS2',axes:['a','gap'],
 properties:tmdProps,doi:'10.6084/m9.figshare.6815705.v8',dataset:'JARVIS-DFT 2D',
 processing:'単層の配位判定、面内格子定数・層厚・平均 M–X 距離を算出'
}
export const tmdBulk={
 ...tmd,types:['1T','2H','3R'],axes:['spacing','gap'],doi:source,dataset:'JARVIS-DFT 3D',
 properties:{spacing:'M面の間隔 (Å)',separation:'層間のX面間隔 (Å)',...tmdProps},
 processing:'バルクの配位判定、面内格子定数・層厚・層間隔・平均 M–X 距離を算出'
}
export const families={
 tmd,
 mxene:{
  sites:['M','X','T','n','hollow'],labels:{T:'終端基 T',hollow:'吸着位置',n:'層数 n'},
  types:['ABC','ABA'],example:'Ti3C2O2',axes:['width','pbe0'],
  properties:{width:'シート厚 d (Å)',a:common.a,mt:'平均 M–T 距離 (Å)',mx:'平均 M–X 距離 (Å)',
              pbe:'ギャップ PBE (eV)',pbe0:'ギャップ PBE0 (eV)'},
  doi:'10.5281/zenodo.14858916',dataset:'MXgap',author:'D. Ontiveros et al.',
  processing:'database_full から列を抽出、化学式を整形、上下表面の距離を平均'
 },
 'ruddlesden-popper':{
  sites:['A','B'],types:['n=1','n=2','n=3'],kindLabel:'層数',example:'Sr2TiO4',axes:['distortion','gap'],
  properties:{equator:'面内 B–O 距離 (Å)',apex:'頂点 B–O 距離 (Å)',distortion:'B–O 距離比（頂点 / 面内）',
   a:common.a,c:common.c,ratio:common.ratio,gap:tmdProps.gap,
   formation:common.formation,density:common.density,moment:common.moment},
  processing:'正方晶の積層・配位判定、格子定数・平均 B–O 距離・距離比を算出'
 },
 delafossite:{
  sites:['A','B'],types:['3R','2H'],example:'CuAlO2',axes:['formation','gap'],
  properties:{gap:'ギャップ optB88-vdW (eV)',mbj:'ギャップ mBJ (eV)',ao:'A–O 距離 (Å)',bo:'B–O 距離 (Å)',...common}
 },
 'max-phase':{
  sites:['M','A','X'],types:['211','312','413'],example:'Ti3SiC2',axes:['a','c'],
  properties:{mx:'M–X 距離 (Å)',ma:'M–A 距離 (Å)',...common}
 }
}

const {width,a,mt,mx}=families.mxene.properties
export const mxeneLa={
 ...families.mxene,example:'La2CBr2',properties:{width,a,mt,mx},axes:['width','a'],
 processing:'database_La から構造量を抽出、上下表面の距離を平均、原表 T_label が O で組成に H を含む終端は O2H2 と表示'
}
export function expandMXene({columns,rows}){
 return rows.map(row=>Object.fromEntries(columns.map((key,i)=>[key,row[i]])))
}

export function initial(family){
 return {q:'',sites:{},kind:'',x:family.axes[0],y:family.axes[1],xMin:'',xMax:'',yMin:'',yMax:'',
         sort:'formula',asc:true,selected:''}
}
function within(value,lo,hi){
 if(lo===''&&hi==='')return true
 return Number.isFinite(value)&&(lo===''||value>=lo)&&(hi===''||value<=hi)
}
export function selectRows(data,f){
 const q=f.q.normalize('NFKC').trim().toLowerCase()
 const exact=q&&data.some(r=>r.formula.toLowerCase()===q)
 const sites=Object.entries(f.sites).filter(([,el])=>el)
 return data.filter(r=>(!f.kind||r.kind===f.kind)&&sites.every(([s,el])=>r[s]===el)
  &&(!q||(exact?r.formula.toLowerCase()===q:[r.formula,r.original,r.jid].some(v=>v.toLowerCase().includes(q))))
  &&within(r[f.x],f.xMin,f.xMax)&&within(r[f.y],f.yMin,f.yMax))
 .sort((r,s)=>{
  const a=r[f.sort],b=s[f.sort]
  if(a==null||b==null)return Number(a==null)-Number(b==null)
  const order=typeof a==='number'?a-b:a.localeCompare(b,'en',{numeric:true})
  return f.asc?order:-order
 })
}
export function series(rows,x,y){
 const points=rows.filter(r=>Number.isFinite(r[x])&&Number.isFinite(r[y]))
 const n=points.length
 if(!n)return {points,r:null}
 const mean=k=>points.reduce((s,p)=>s+p[k],0)/n
 const mx=mean(x),my=mean(y)
 let xx=0,yy=0,xy=0
 for(const p of points){
  const dx=p[x]-mx,dy=p[y]-my
  xx+=dx*dx;yy+=dy*dy;xy+=dx*dy
 }
 const variable=k=>points.some(p=>p[k]!==points[0][k])
 const r=n>=3&&variable(x)&&variable(y)?xy/Math.sqrt(xx*yy):null
 return {points,r,mx,my}
}
export function exportRows(rows,columns,family={}){
 const mx=family.dataset==='MXgap'
 const citation=(family.author||'K. Choudhary')+', '+(family.dataset||'JARVIS-DFT 3D')+', '+(family.doi||source)
 const processing=family.processing||'構造抽出、サイト順の組成式、六方晶表示、平均原子間距離、弾性率の整合性確認'
 return [[...Object.values(columns),'原資料 URL','出典','ライセンス','加工'],
  ...rows.map(r=>[...Object.keys(columns).map(k=>cellValue(r,k)),mx?'https://doi.org/'+family.doi:recordURL(r.jid),
   citation,'https://creativecommons.org/licenses/by/4.0/','Bussei Data & AI '+processing])]
}
