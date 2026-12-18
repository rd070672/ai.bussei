// 標準化してから k-means で分類する。全データで学習し、フィルターでは再学習しない。
export const features = row => [Math.log(row.K_VRH), Math.log(row.G_VRH),
  Math.log(row.volume / row.nsites), Math.log1p(row.elastic_anisotropy)]
export const distance2 = (a,b) => a.reduce((sum,x,i) => sum + (x-b[i])**2,0)
const mean = points => points[0].map((_,i)=>points.reduce((sum,x)=>sum+x[i],0)/points.length)

function fit(points,start,k) {
  const centers = [points[start]]
  while (centers.length < k) {
    const nearest = points.map(x=>Math.min(...centers.map(c=>distance2(x,c))))
    centers.push(points[nearest.indexOf(Math.max(...nearest))])
  }
  let assignment = []
  for (let step=0;step<150;step++) {
    const next = points.map(x=>{
      const distances = centers.map(c=>distance2(x,c))
      return distances.indexOf(Math.min(...distances))
    })
    if (next.every((v,i)=>v===assignment[i])) {
      return {centers,assignment,loss:points.reduce((s,x,i)=>s+distance2(x,centers[next[i]]),0)}
    }
    assignment=next
    for (let j=0;j<k;j++) {
      const members=points.filter((_,i)=>assignment[i]===j)
      if (!members.length) throw Error('空のクラスタを検出')
      centers[j]=mean(members)
    }
  }
  throw Error('k-means が収束していません')
}
export function analyze(data) {
  if (data.rows.length!==1181) throw Error('想定外のデータ件数')
  const ids=new Set()
  const rows=data.rows.map(values=>{
    const row=Object.fromEntries(data.columns.map((col,i)=>[col,values[i]]))
    const {material_id:id,formula,space_group:sg,nsites:n,volume,K_VRH:K,G_VRH:G,elastic_anisotropy:A}=row
    if (!/^mp-\d+$/.test(id)||ids.has(id)||!/^[A-Z][A-Za-z0-9()]*$/.test(formula)||
        !Number.isInteger(sg)||sg<1||sg>230||!Number.isInteger(n)||n<1||
        !values.slice(2).every(Number.isFinite)||!(K>0&&G>0&&volume>0&&A>=0)) throw Error('不正な行 '+id)
    ids.add(id)
    return {...row,volume_per_atom:volume/n,young_modulus:9*K*G/(3*K+G)}
  })
  const raw=rows.map(features)
  const mu=mean(raw)
  const sigma=mean(raw.map(x=>x.map((v,j)=>(v-mu[j])**2))).map(Math.sqrt)
  const points=raw.map(x=>x.map((v,j)=>(v-mu[j])/sigma[j]))
  // 初期点の選び方を固定し、8通りのうち群内平方和が最小の結果を使う。
  const models=Array.from({length:8},(_,i)=>fit(points,Math.floor(i*points.length/8),4))
  const best=models.reduce((a,b)=>a.loss<=b.loss?a:b)
  const order=best.centers.map((_,i)=>i).sort((a,b)=>best.centers[a][0]-best.centers[b][0])
  return {
    source:data.source,version:data.version,mean:mu,std:sigma,
    records:rows.map((row,i)=>({...row,cluster:'ABCD'[order.indexOf(best.assignment[i])]}))
  }
}
