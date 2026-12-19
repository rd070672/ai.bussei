import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {aggregate,ranking,databases,csv} from '../.vitepress/theme/supercon.mjs'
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
  assert(rows.length>100)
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
 assert.equal(table.rows.length,aggregate(data.groups,'paired').length)
 assert(!d.features.includes(d.target))
})
