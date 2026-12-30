import {downloadResult} from './interaction-events.mjs'
import {mpTables,mpLabel} from './mp-tables.mjs'
export const cc='https://creativecommons.org/licenses/by/4.0/'
const mit='https://ai.bussei.jp/matminer-license.txt'
export const sources={
 ...Object.fromEntries(Object.keys(mpTables).map(k=>[k,[mpLabel+' · A. Jain et al. · 10.1063/1.4812323 · BY-C subset · https://materialsproject.org/about/terms · 抽出・加工 Bussei.jp','https://registry.opendata.aws/materials-project/',cc]])),
 jarvis2d:['K. Choudhary, JARVIS-DFT 2D v8','10.6084/m9.figshare.6815705.v8',cc],
 mc2d:['D. Campi et al., MC2D v1','10.24435/materialscloud:36-nd',cc],
 supercon:['L. Foppiano, NIMS SuperCon2 · Bussei.jp verified and corrected experimental subset','https://ai.bussei.jp/supercon#references',cc],
 superconMatched:['K. Hamidieh (2018)、S. Lee & O. A. von Lilienfeld (2024) を組成ごとに統合','https://ai.bussei.jp/supercon#references',cc],
 xafs:['Z. Lin (2025), Experimental XANES Dataset for CGXAS Model','10.5281/zenodo.17356346',cc],
 elastic:['M. de Jong et al. / matminer','10.6084/m9.figshare.7108787.v2',mit],
 core:['Princeton University / MagNet','https://huggingface.co/datasets/minjiechen/MagNet',cc],
 magnets:['W. Xia et al. / NovoMag','10.5281/zenodo.17399362',cc],
 xanes:['T. Chamarelli Felipe et al. / Fe and Mn K-edge XANES reference standards','10.5281/zenodo.22554443',cc],
 xanesMdr:['M. Ishii, Industrial Application and Partnership Division / SPring-8 BL14B2, MDR XAFS DB','10.48505/nims.1447',cc],
 xanesLisa:['A. Puri / LISA XAS Database, ESRF BM08','10.5281/zenodo.10778098',cc],
 xanesCd:['M.-L. Pons / Cd K-edge XAS spectra of Cd reference compounds relevant to the soil/plant system','10.5281/zenodo.4643558',cc],
 glassmd:['M. Wang / Zr44Cu56','10.5281/zenodo.18066041',cc],
 coatings:['H. Ke et al. / Interfacial spin-order engineering','10.6084/m9.figshare.31444576.v1',cc],
 process:['D. Taniushkina et al. / Steel process–property dataset','10.5281/zenodo.24231683',cc],
 transport:['D. Kaczorowski / EuIn₂As₂','10.5281/zenodo.19160605',cc],
 trends:['arXiv API / cond-mat.*','https://info.arxiv.org/help/api/tou.html','https://creativecommons.org/publicdomain/zero/1.0/'],
 heusler:['Hacking Materials / Citrine (2018)','10.6084/m9.figshare.7250429.v1',mit],
 steel:['Hacking Materials / Citrine (2018)','10.6084/m9.figshare.7250453.v1',mit],
 thermoelectric:['Hacking Materials / UCSB (2021)','10.6084/m9.figshare.14746212.v1',cc],
 dielectric:['I. Petousis et al. / Hacking Materials (2018)','10.6084/m9.figshare.7108790.v2',mit],
 phase:['R. Arróyave, J. Saal & D. Shin, ORCHID (2026)','10.5281/zenodo.24909113',cc],
 glass:['Y. Kawazoe et al. (1997) / matminer','10.6084/m9.figshare.7230788.v1','https://ai.bussei.jp/matminer-license.txt'],
 composites:['V. Milyutin et al. (v2)','10.6084/m9.figshare.25975198.v2',cc],
 ribbons:['C. S. Ragusa et al., HEFMAG','10.5281/zenodo.8292861',cc],
 papers:['arXiv API / cond-mat.*','https://export.arxiv.org/api/query','https://creativecommons.org/publicdomain/zero/1.0/']
}
export const unique=a=>[...new Set(a)]
export const average=a=>a.reduce((s,x)=>s+x,0)/a.length
export const fmt=n=>n.toLocaleString('ja-JP')
export function encode(header,rows,key,change='') {
 const extra=sources[key]||[]
 const quote=v=>{
   let s=String(v??'')
   if(typeof v==='string' && (/^\s*[=+@-]/.test(s)||/^[\t\r\n]/.test(s))&&!/^[+-]?\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?$/.test(s))s="'"+s
   return '"'+s.replaceAll('"','""')+'"'
 }
 const line=a=>a.map(quote).join(',')
 return '\ufeff'+[line(extra.length?[...header,'source','doi_or_url','license','processing']:header),
   ...rows.map(r=>line(extra.length?[...r,...extra,change]:r))].join('\r\n')+'\r\n'
}
export function save(key,header,rows,change){
 if(!rows.length)return
 const a=document.createElement('a')
 a.download='bussei-'+key+'-'+rows.length+'.csv'
 a.href=URL.createObjectURL(new Blob([encode(header,rows,key,change)],{type:'text/csv;charset=utf-8'}))
 document.body.appendChild(a);downloadResult(a);a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

// 1試料ずつ留保する。全試料由来の平均・分散や、測定後の物性値は特徴量に使わない。
export function predict(rows) {
 const total=rows.reduce((n,r)=>n+r[7],0)
 return rows.map(a=>{
   const train=rows.filter(b=>a!==b).map(b=>[b,
     (Math.log10(a[1]/b[1])/2)**2+((a[2]-b[2])/650)**2+
     ((a[3]-b[3])/900)**2+((a[4]-b[4])/60)**2+Number(a[5]!==b[5])])
   train.sort((x,y)=>x[1]-y[1]||x[0][0]-y[0])
   return [...a,average(train.slice(0,5).map(t=>t[0][7])),(total-a[7])/(rows.length-1)]
 })
}

export function glassMap(rows){
 const samples=new Map()
 for(const r of rows){
   if(r[4]!=='ok')continue
   const key=r[6].join(',')
   const item=samples.get(key)||{xyz:r[6],hits:0,n:0}
   item.hits+=Number(r[2]==='AM');item.n++;samples.set(key,item)
 }
 const train=[...samples.values()],out=[]
 if(train.length<5)return out
 for(let a=0;a<=100;a+=2)for(let b=0;b<=100-a;b+=2){
   const c=100-a-b
   const near=[]
   for(const {xyz:[x,y,z],hits,n} of train){
     const d=(x-a)**2+(y-b)**2+(z-c)**2
     if(d>0&&d<=144)near.push([d,hits/n])
   }
   if(near.length<5)continue
   near.sort((p,q)=>p[0]-q[0])
   const list=near.filter(t=>t[0]<=near[4][0])
   out.push([a,b,c,average(list.map(t=>t[1])),list.length,Math.sqrt(near[4][0])])
 }
 return out
}

export function phaseRows(diagram,phase=''){
 const rows=[]
 const {tdb,elements,regions,invariants,original_source:src}=diagram
 const add=(type,id,pair,name,x,t)=>rows.push([tdb,...elements,type,id,pair,name,x,t,src.citation,src.doi])
 regions.forEach((pair,i)=>{
   if(phase&&!pair.some(r=>r.phase===phase))return
   const label=pair.map(r=>r.phase).join(' / ')
   for(const curve of pair)curve.x.forEach((x,j)=>add('boundary',i+1,label,curve.phase,x,curve.T[j]))
 })
 invariants.forEach(({points,T},i)=>{
   if(phase&&!points.some(p=>p.phase===phase))return
   const label=points.map(p=>p.phase).join(' / ')
   points.forEach(p=>add('invariant',i+1,label,p.phase,p.x,T))
 })
 return rows
}

export function tally(items){
 const counts=new Map()
 for(const item of items)counts.set(item,(counts.get(item)||0)+1)
 return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
}
export function monday(date){
 const day=new Date(date+'T00:00:00Z')
 day.setUTCDate(day.getUTCDate()-(day.getUTCDay()+6)%7)
 return day.toISOString().slice(0,10)
}
export function trend(data,rows){
 const selected=new Map(tally(rows.map(r=>monday(r.date))))
 return tally(data.map(r=>monday(r.date))).sort(([a],[b])=>a.localeCompare(b))
 .map(([date,n])=>[date,selected.get(date)||0,n,(selected.get(date)||0)/n])
}
