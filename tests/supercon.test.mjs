import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {aggregate,ranking,databases,systems,csv} from '../.vitepress/theme/supercon.mjs'
import {preset,describe} from '../.vitepress/theme/ml-data.mjs'
const read=k=>JSON.parse(gunzipSync(readFileSync(new URL('../data/lab/'+k+'.json.gz',import.meta.url))))
const [data]=read('supercon')
test('異なる温度を一度ずつ数え、常圧と圧力不明を区別する',()=>{
 const g=[[['uci','MgB2',37,''],['lee','Mg2B4',37,'ambient pressure'],['nims','MgB2',39,'applied pressure']]]
 assert.equal(aggregate(g,'all')[0].tc,38)
 assert.equal(aggregate(g,'ambient')[0].tc,37)
 assert.equal(aggregate(g,'nims')[0].tc,39)
 assert.equal(csv([['=1','FeSe',-1]]),'\uFEFF"\'=1","FeSe","-1"')
})
test('全データの相関の範囲と降順、散布図との数値一致',()=>{
 assert.equal(data.groups.length,17008)
 assert.equal(data.names.length,409)
 assert.equal(new Set(data.names).size,409)
 for(const tab of Object.keys(databases)){
  const rows=aggregate(data.groups,tab)
  if(tab==='verified')assert.equal(rows.length,8)
  else assert(rows.length>100)
  for(const metric of [0,1]){
   const order=ranking(data,tab,metric,'abs')
   assert.equal(order.length,409)
   for(const [j,f] of order.entries()){
    assert(f.n<=rows.length)
    assert(f.v===null || Number.isFinite(f.v)&&Math.abs(f.v)<=1)
    if(j)assert(Math.abs(order[j-1].v)>=Math.abs(f.v))
   }
  }
  const best=ranking(data,tab,0,'abs')[0]
  const x=read('supercon-f'+Math.floor(best.i/data.width))[best.i%data.width]
  let n=0,sx=0,sy=0,xx=0,yy=0,xy=0
  for(const {id,tc} of rows){
   const a=x[id]
   if(!Number.isFinite(a))continue
   n++;sx+=a;sy+=tc;xx+=a*a;yy+=tc*tc;xy+=a*tc
  }
  assert.equal(n,best.n)
  assert(Math.abs((n*xy-sx*sy)/Math.sqrt((n*xx-sx*sx)*(n*yy-sy*sy))-best.r)<1e-7)
 }
})
test('すべての特徴量は統合表と同じ行数、MLの目的変数はTc',async()=>{
 let cols=0
 for(let i=0;i<data.names.length;i+=data.width)for(const col of read('supercon-f'+i/data.width)){
  assert.equal(col.length,data.groups.length);cols++
 }
 assert.equal(cols,data.names.length)
 const table=await preset('supercon',read),d=describe(table)
 assert.equal(table.header[d.target],'Tc_K')
 assert.deepEqual(table.rows.map(r=>r.slice(0,2)),aggregate(data.groups,'verified').map(r=>[r.formula,r.tc]))
 const matched=await preset('superconMatched',read)
 assert.equal(matched.rows.length,2850)
 const agreed=data.groups.filter(rows=>['lee','uci'].every(k=>rows.some(x=>x[0]===k))&&new Set(rows.filter(x=>x[0]!=='nims').map(x=>x[2])).size===1)
 assert.deepEqual(matched.rows.map(r=>r.slice(0,2)),agreed.map(g=>g.find(x=>x[0]==='uci').slice(1,3)))
 assert(!d.features.includes(d.target))
})
test('材料系ラベル・抽出数と各系の相関が一致する',()=>{
 assert.equal(data.systems.length,data.groups.length)
 for(const [formula,expected] of [['FeSe','fe'],['CaFeAsH','fe'],['YBa2Cu3O7','cu'],['La1H10','hydride'],['H3S1','hydride'],['MgB2','mgb'],['Nb','element']]){
  const i=data.groups.findIndex(g=>g.some(r=>r[1]===formula))
  assert.equal(data.systems[i],expected,formula)
 }
 for(const tab of Object.keys(databases)){
  const rows=aggregate(data.groups,tab)
  let total=0
  for(const key of Object.keys(systems)){
   const subset=rows.filter(r=>data.systems[r.id]===key)
   total+=subset.length
   const ranked=ranking(data,tab,0,'abs',key)
   if(!subset.length){assert.deepEqual(ranked,[]);continue}
   assert.equal(ranked.length,409)
   assert.equal(ranked.find(f=>f.i===0).n,subset.length)
   const f=ranked[0]
   if(f.r==null)continue
   const col=read('supercon-f'+Math.floor(f.i/data.width))[f.i%data.width]
   const valid=subset.filter(r=>Number.isFinite(col[r.id]))
   const mean=fn=>valid.reduce((sum,r)=>sum+fn(r),0)/valid.length
   const mx=mean(r=>col[r.id]),my=mean(r=>r.tc)
   const pearson=mean(r=>(col[r.id]-mx)*(r.tc-my))/Math.sqrt(mean(r=>(col[r.id]-mx)**2)*mean(r=>(r.tc-my)**2))
   assert(Math.abs(pearson-f.r)<1e-7,tab+'/'+key)
  }
  assert.equal(total,rows.length)
 }
})

test('原資料、訂正履歴と集計の対象を区別する',()=>{
 const high=data.history.filter(x=>x[2]>=200)
 assert.deepEqual([high.length,high.filter(r=>r[0]==='nims').length,high.filter(r=>!r[3]).length],[193,191,116])
 const rows=data.groups.flat()
 assert.equal(rows.length+data.history.filter(x=>x[8]==null).length,43180)
 const corrected=rows.find(r=>r[4]==='61ba9932ab9e3e9324c50e89')
 assert.deepEqual(corrected.slice(1,3),['YBa2Cu2.7Co0.3O7',33])
 assert.equal(corrected[5],'10.1063/1.1850383')
 assert.equal(high.find(r=>r[4]===corrected[4])[2],300)
 assert.equal(rows.filter(r=>r[2]>=200).length,1)
 assert.deepEqual(rows.filter(r=>r[5]===corrected[5]).map(r=>r[2]).sort((a,b)=>a-b),[33,90])
 assert.ok(data.history.some(r=>r[1]==='YBa'&&r[6]==='rejected'))
 assert.ok(high.filter(r=>r[5]==='10.1103/physrevb.99.220502'&&r[1]==='YH6').every(r=>r[6]==='theory'))
 assert.ok(rows.some(r=>r[1]==='Bi4O4S3'&&r[2]===5&&r[6]==='experiment'))
 assert.ok(rows.every(r=>!['theory','pending','rejected'].includes(r[6])))
 assert.ok(aggregate(data.groups,'all').every(g=>g.raw.every(r=>r[6]!=='extracted')))
 assert.ok(aggregate(data.groups,'ambient').every(g=>g.raw.every(r=>r[7]==='ambient')))
 assert.ok(aggregate(data.groups,'verified').every(g=>g.raw.every(r=>r[6]==='experiment'&&r[5])))
 assert.deepEqual(data.reviews,JSON.parse(readFileSync('scripts/supercon-reviews.json')))
})
