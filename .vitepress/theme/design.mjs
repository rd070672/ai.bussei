export function pareto(points,dx=1,dy=1){
 const sorted=[...points].sort((a,b)=>dx*(b.x-a.x)||dy*(b.y-a.y))
 let top=-Infinity,last,front=new Set()
 for(const p of sorted){
  const y=dy*p.y
  if(y>top||y===top&&p.x===last){
   top=y;last=p.x;front.add(p.id)
  }
 }
 return front
}
export function rank(points,dx,dy,tx,ty,weight){
 const good=(p)=>dx*(p.x-tx)>=0&&dy*(p.y-ty)>=0
 const front=pareto(points,dx,dy)
 const range=a=>Math.max(...a)-Math.min(...a)||1
 const rx=range(points.map(p=>p.x)),ry=range(points.map(p=>p.y))
 return points.map(p=>({...p,pareto:front.has(p.id),hit:good(p),gap:Math.hypot(
  Math.sqrt(weight)*Math.max(0,dx*(tx-p.x))/rx,
  Math.sqrt(1-weight)*Math.max(0,dy*(ty-p.y))/ry
 )})).sort((a,b)=>b.hit-a.hit||a.gap-b.gap||b.pareto-a.pareto||dx*(b.x-a.x)||dy*(b.y-a.y))
}
// Interpolate chemical compositions only. Mechanical responses come from 5 nearest measured compositions.
export function steelCandidates(samples){
 const columns=Object.keys(samples[0]).filter(k=>k.endsWith('_wt_pct'))
 const base=samples.filter(r=>[r.UTS_MPa,r.elongation_pct,...columns.map(k=>r[k])].every(Number.isFinite))
 .map(r=>({id:String(r.row),x:r.UTS_MPa,y:r.elongation_pct,v:columns.map(k=>r[k]),kind:'実測'}))
 const key=v=>v.map(x=>x.toFixed(7)).join(',')
 const known=new Set(samples.map(r=>key(columns.map(k=>r[k])))),extra=[]
 function distance(train){
  const sd=columns.map((_,j)=>{
   const avg=train.reduce((s,r)=>s+r.v[j],0)/train.length
   return Math.sqrt(train.reduce((s,r)=>s+(r.v[j]-avg)**2,0)/train.length)||1
  })
  return (v,w)=>Math.sqrt(v.reduce((s,a,j)=>s+((a-w[j])/sd[j])**2,0))
 }
 function estimate(v,train,dist){
  const nn=train.map(o=>[dist(o.v,v),o]).sort((a,b)=>a[0]-b[0]).slice(0,5)
  const avg=k=>nn.reduce((s,[d,o])=>s+o[k]/d,0)/nn.reduce((s,[d])=>s+1/d,0)
  return {x:avg('x'),y:avg('y'),nearest:nn[0][0]}
 }
 const dist=distance(base),mae={x:0,y:0}
 const groups=base.map(r=>key(r.v))
 for(const [i,r] of base.entries()){
  // Withhold every measurement of this composition, including repeats.
  const train=base.filter((_,j)=>groups[j]!==groups[i])
  const pred=estimate(r.v,train,distance(train))
  mae.x+=Math.abs(pred.x-r.x)/base.length
  mae.y+=Math.abs(pred.y-r.y)/base.length
  const near=train.map(b=>[dist(r.v,b.v),b]).sort((a,b)=>a[0]-b[0])
  for(const [,b] of near.slice(0,4)){
   const v=r.v.map((x,j)=>(x+b.v[j])/2)
   if(known.has(key(v)))continue
   known.add(key(v))
   extra.push({id:r.id+' × '+b.id,kind:'推定',v,...estimate(v,base,dist)})
  }
 }
 return {columns,base,extra,mae}
}
