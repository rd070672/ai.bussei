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
export const families={
 delafossite:{
  sites:['A','B'],types:['3R','2H'],example:'CuAlO2',axes:['formation','gap'],
  properties:{gap:'ギャップ optB88-vdW (eV)',mbj:'ギャップ mBJ (eV)',ao:'A–O 距離 (Å)',bo:'B–O 距離 (Å)',...common}
 },
 'max-phase':{
  sites:['M','A','X'],types:['211','312','413'],example:'Ti3SiC2',axes:['a','c'],
  properties:{mx:'M–X 距離 (Å)',ma:'M–A 距離 (Å)',...common}
 }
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
 const sites=Object.entries(f.sites).filter(([,el])=>el)
 return data.filter(r=>(!f.kind||r.kind===f.kind)&&sites.every(([s,el])=>r[s]===el)
  &&(!q||[r.formula,r.original,r.jid].some(v=>v.toLowerCase().includes(q)))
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
export function exportRows(rows,columns){
 return [[...Object.values(columns),'JARVIS URL','出典','ライセンス','加工'],
  ...rows.map(r=>[...Object.keys(columns).map(k=>cellValue(r,k)),recordURL(r.jid),
   'K. Choudhary, JARVIS-DFT 3D, '+source,'https://creativecommons.org/licenses/by/4.0/',
   'Bussei AI 構造抽出、サイト順の組成式、六方晶表示、平均原子間距離、弾性率の整合性確認'])]
}
