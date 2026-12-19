import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {records,sources} from '../.vitepress/theme/magnetostriction-data.mjs'
import {convertedErrors,composition,grouped,predict,validate,lambda,electronic,readSeries,fields} from '../.vitepress/theme/magnetostriction.mjs'
import {preset,describe} from '../.vitepress/theme/ml-data.mjs'
const table=JSON.parse(gunzipSync(readFileSync(new URL('../data/lab/prop-elements.json.gz',import.meta.url))))
const close=(x,y,eps=1e-8)=>assert.ok(Math.abs(x-y)<eps,x+' != '+y)

test('磁歪の文献表と出典、原子比の同一性',()=>{
 assert.equal(records.length,82)
 assert.equal(new Set(records.map(r=>composition(r.formula,table).key)).size,57)
 assert.equal(new Set(records.map(r=>r.ref)).size,sources.length)
 for(const r of records){
  assert.match(sources[r.ref-1][1],/^https:/)
  for(const [a,b,c,l] of [[100,r.b1,r.diff,r.l100],[111,r.b2,r.c44,r.l111]]){
   const v=lambda(a,b,c)
   if(v!=null&&l!=null)close(v,l,r.formula==='Fe83Ga17'?5:1.1)
  }
 }
 assert.equal(composition('Fe70Co30',table).key,composition('Co0.3Fe0.7',table).key)
 for(const bad of ['Fe-2','Fe2?','Fe(Al)2','Abc','','0','Cu0','Fe0.','Fe.'])assert.equal(composition(bad,table),null)
 assert.equal(records.find(r=>r.formula==='Co3Si').l100,-966)
 assert.equal(records.find(r=>r.formula==='Gd3Fe5O12').l100,0)
 assert.equal(records.find(r=>r.formula==='Fe70Co30').l111,-10)
})
test('磁歪の単位変換、せん断の係数、異方性の符号',()=>{
 close(lambda(100,-2.88,96),20)
 close(lambda(111,13.86,132),-35)
 for(const invalid of [0,'',-4,null,Infinity,NaN])assert.equal(lambda(100,-2.88,invalid),null)
 assert.equal(lambda(111,0,10),0)
 const a=electronic({volume:12,xi:60,orb:0.03,up:-2,down:0,sf:0.45,slope:0.05})
 close(a.bruno,-6.0081623775)
 close(a.base,0)
 close(a.delta,2)
 close(a.total,160.2176634*0.05/12)
 assert.equal(electronic({volume:0,xi:55,orb:0.1}),null)
 const z=electronic({volume:12,xi:60,orb:0.03,up:-4,down:3})
 assert.equal(z.flip,null)
 close(z.base,a.bruno)
})
test('同一組成を学習に含めず検証する',()=>{
 const exp=records.filter(r=>r.type==='実験')
 for(const [k,n] of [['l100',30],['l111',24],['b1',10],['b2',4]]){
  const g=grouped(exp,k,table),v=validate(g)
  assert.equal(g.length,n)
  assert.ok(v.y.every(Number.isFinite))
  const without=g.slice(1)
  close(predict(without,g[0]).value,v.y[0])
  close(predict([...g,{...g[0],y:99999}],g[0]).value,v.y[0])
 }
 const g=grouped(exp,'l100',table)
 assert.equal(g.find(o=>o.formula==='Fe').values.length,4)
 assert.equal(validate(g.slice(0,3)),null)
 assert.equal(predict(g.slice(0,3),g[0]),null)
})
test('電子状態 CSV の単位・重複、組成別残差補正、未知組成',()=>{
 const rows=['Fe','Co','Fe2Co','FeCo','Ni'].map((s,i)=>[s,100,120,12,60,0.02*i,'',-1,i/10,i<4?2-i:''].join(','))
 const parse=lines=>readSeries([fields.join(','),...lines].join('\n'),table)
 const series=parse(rows),train=series.filter(o=>o.y!=null)
 assert.equal(train.length,4)
 assert.equal(series[4].y,null)
 assert.ok(Number.isFinite(predict(train,series[4],1).value))
 const check=validate(train,1)
 for(const [i,o] of train.entries()){
  close(o.row.b,check.reference[i])
  close(check.y[i],o.base+predict(train.filter(u=>u!==o),o,1).value)
 }
 assert.throws(()=>parse([...rows,rows[3].replace('FeCo','Co50Fe50')]),/重複/)
 assert.throws(()=>parse([rows[0].replace(',100,',',001,')]),/行目/)
 assert.throws(()=>parse([rows[0].replace(',120,',',,')]),/行目/)
})
test('ML の磁歪プリセットでは実験 λ100 と組成の特徴量だけを使用',async()=>{
 const t=await preset('magnetostriction',key=>{assert.equal(key,'prop-elements');return table})
 assert.equal(t.rows.length,30)
 assert.equal(t.header[describe(t).target],'lambda100_ppm')
 assert.ok(t.header.slice(2).every(h=>h.startsWith('MagpieData mean ')))
})

test('換算誤差は文献ごとの剛性を使い同一組成で平均する',()=>{
 const exp=records.filter(r=>r.type==='実験')
 const b1=grouped(exp,'b1',table),b2=grouped(exp,'b2',table)
 const a=convertedErrors(exp,b1,validate(b1),100),b=convertedErrors(exp,b2,validate(b2),111)
 assert.equal(a.pairs.length,8)
 assert.equal(a.n,9)
 assert.equal(b.pairs.length,2)
 assert.ok(a.pairs.every(p=>Number.isFinite(p.error)))
 const same=[{formula:'Fe',l100:20,b1:-3,diff:100},{formula:'Fe2',l100:42,b1:-3.15,diff:50}]
 const g=grouped(same,'b1',table)
 close(convertedErrors(same,g,{y:[-3]},100).mae,1)
})
