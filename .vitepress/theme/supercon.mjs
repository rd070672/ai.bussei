import {downloadResult} from './interaction-events.mjs'
export const databases={all:'標準集計',verified:'原論文確認済み',paired:'UCI ＋ Lee',uci:'UCI',lee:'SuperCon（Lee ら）',nims:'SuperCon2（NIMS）',ambient:'常圧のみ'}
export const sourceNames={uci:'UCI',lee:'Lee',nims:'NIMS'}
// Labels describe elemental composition only, not the pairing mechanism.
export const systems={
 cu:['Cu系（銅酸化物）','#c84a11','#ff9258'],
 fe:['Fe系','#1957cb','#79adff'],
 hydride:['水素系','#a20f83','#ff8dd9'],
 ni:['Ni系（酸化物）','#008995','#55dfed'],
 oxide:['その他の酸化物','#967000','#f4d050'],
 mgb:['Mg–B系','#733ec8','#c4a1ff'],
 boron:['その他のB含有系','#10824c','#76d59f'],
 carbon:['C含有系','#b12e4b','#ff8196'],
 chalcogen:['S・Se・Te含有系','#3f799a','#9ec1d0'],
 element:['単体','#383340','#efeff7'],
 other:['その他','#868998','#9094aa']
}
export function included(r,tab){
 if(tab==='verified')return r[6]==='experiment'
 if(tab==='all'||tab==='ambient'){
  const ambient=r[7]?r[7]==='ambient':r[3]==='ambient pressure'
  return r[6]!=='extracted'&&(tab==='all'||ambient)
 }
 return tab==='paired'?['lee','uci'].includes(r[0]):r[0]===tab
}
export function aggregate(groups,tab){
 const rows=[]
 groups.forEach((group,id)=>{
  const raw=group.filter(r=>included(r,tab))
  if(!raw.length)return
  const t=[...new Set(raw.map(r=>r[2]))].sort((a,b)=>a-b),m=t.length>>1
  rows.push({id,formula:raw[0][1],tc:t.length%2?t[m]:(t[m-1]+t[m])/2,min:t[0],max:t.at(-1),raw,
   sources:[...new Set(raw.map(r=>sourceNames[r[0]]))].join(' / ')})
 })
 return rows
}
export function ranking(data,tab,metric,direction,system=""){
 const value=x=>direction==='abs'?Math.abs(x):direction==='positive'?x:-x
 const scores=system?data.bySystem[tab][system]:data.scores[tab]
 const list=(scores||[]).map(([r,rho,n],i)=>({i,name:data.names[i],family:data.families[i],r,rho,n,v:metric===0?r:rho}))
 list.sort((a,b)=>a.v==null?Number(b.v!=null):b.v==null?-1:value(b.v)-value(a.v)||a.i-b.i)
 return list.map((f,index)=>({...f,rank:f.v==null?'—':index+1}))
}
export function csv(rows){
 const cell=x=>{
  let s=String(x??'')
  if(typeof x==='string'&&/^[\s]*[=+@-]/.test(s))s="'"+s
  return '"'+s.replaceAll('"','""')+'"'
 }
 return '\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n')
}
export function exportCsv(file,rows){
 const url=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download=file+'.csv';downloadResult(a)
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}
