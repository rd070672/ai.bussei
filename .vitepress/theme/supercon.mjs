export const databases={all:'3資料を統合',paired:'UCI ＋ Lee',uci:'UCI',lee:'SuperCon（Lee ら）',nims:'SuperCon2（NIMS）',ambient:'常圧のみ'}
export const sourceNames={uci:'UCI',lee:'Lee',nims:'NIMS'}
export function aggregate(groups,tab){
 const rows=[]
 groups.forEach((group,id)=>{
  const raw=tab==='all'?group:group.filter(r=>tab==='ambient'?r[3]==='ambient pressure':tab==='paired'?['lee','uci'].includes(r[0]):r[0]===tab)
  if(!raw.length)return
  const t=[...new Set(raw.map(r=>r[2]))].sort((a,b)=>a-b),m=t.length>>1
  rows.push({id,formula:raw[0][1],tc:t.length%2?t[m]:(t[m-1]+t[m])/2,min:t[0],max:t.at(-1),raw,
   sources:[...new Set(raw.map(r=>sourceNames[r[0]]))].join(' / ')})
 })
 return rows
}
export function ranking(data,tab,metric,direction){
 const value=x=>direction==='abs'?Math.abs(x):direction==='positive'?x:-x
 const list=data.scores[tab].map(([r,rho,n],i)=>({i,name:data.names[i],family:data.families[i],r,rho,n,v:metric===0?r:rho}))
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
 const a=document.createElement('a');a.href=url;a.download=file+'.csv';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}
