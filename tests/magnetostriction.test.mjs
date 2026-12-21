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
 assert.equal(records.length,388)
 assert.equal(new Set(records.map(r=>composition(r.formula,table).key)).size,230)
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
 for(const [k,n] of [['l100',114],['l111',49],['b1',11],['b2',5]]){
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
test('ML の磁歪プリセットは再配布対象の第一原理計算 λ100 と組成の特徴量だけを使用',async()=>{
 const t=await preset('magnetostriction',key=>{assert.equal(key,'prop-elements');return table})
 assert.equal(t.rows.length,11)
 assert.ok(t.rows.every(row=>records.some(r=>[3,13,38,54].includes(r.ref)&&r.formula===row[0]&&r.type==='第一原理計算')))
 assert.equal(t.header[describe(t).target],'lambda100_ppm')
 assert.ok(t.header.includes('mass_variance'))
 assert.ok(t.header.slice(2,10).every(h=>h.startsWith('MagpieData mean ')))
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

import {makeTable} from '../.vitepress/theme/descriptors.mjs'
import {combinedFeatures,associations} from '../.vitepress/theme/alloy-features.mjs'
import {temperatureOK,publicationCV} from '../.vitepress/theme/magnetostriction.mjs'
import {joinDos,dosModel,dosInputs} from '../.vitepress/theme/magnetic-dos.mjs'

test('方向別文献値、読取と換算、温度未確認と室温の区別',()=>{
 assert.equal(records.filter(r=>r.approx).length,121)
 for(const r of records){
  assert.ok(r.locator)
  if(r.raw!=null)close(r.l100,r.raw*2/3,0.51)
 }
 assert.equal(records.filter(r=>r.l100!=null).length,234)
 assert.equal(records.filter(r=>r.l111!=null).length,115)
 const rtGrowth=records.find(r=>r.ref===16&&r.growth==='室温')
 assert.equal(temperatureOK(rtGrowth,'rt'),false)
 assert.equal(temperatureOK(rtGrowth),true)
 assert.equal(temperatureOK({type:'実験',temp:4.2}),false)
 const data=records.filter(r=>r.type==='実験'&&temperatureOK(r))
 const v=publicationCV(data,'l100',table,true,.5)
 assert.equal(v.tests.length,116)
 assert.ok(v.tests.every(r=>r.train>=3&&Number.isFinite(r.y)))
})
test('Magpie と追加指標、反復元素と組成比の不変性',()=>{
 const a=makeTable('formula,MPa\nFeCo,1\nCo50Fe25Fe25,2\nNi,3',table)
 assert.equal(a.head.length,153)
 assert.deepEqual(a.valid[0].slice(2),a.valid[1].slice(2))
 close(a.valid[0][a.head.indexOf('FeCo_pair')],0.5)
 close(a.valid[2][a.head.indexOf('mass_variance')],0)
 assert.equal(a.head.filter(h=>h.startsWith('MagpieData ')).length,130)
 const data=records.filter(r=>r.type==='実験'&&temperatureOK(r))
 const g=grouped(data,'l111',table,true)
 const b=combinedFeatures(g,table)
 assert.equal(b.header.length,146)
 assert.ok(b.rows.every(row=>row.every(Number.isFinite)))
 const t={key:'magnetostriction',header:['formula','lambda111_ppm',...b.header],rows:g.map((o,i)=>[o.formula,o.y,...b.rows[i]])}
 assert.equal(describe(t).target,1)
 assert.ok(describe(t).features.every(i=>i>1))
 assert.equal(associations([2,2,2,2],[1,2,3,4]),null)
 assert.equal(associations([4,2,2,1,null],[1,2,2,4,5]).rho,-1)
})
test('NIMS の立方晶フルホイスラー、同一組成の候補だけを照合',()=>{
 const d=JSON.parse(gunzipSync(readFileSync(new URL('../data/lab/magnetostriction-dos.json.gz',import.meta.url))))
 const a=joinDos(d,records,table),g=dosModel(a)
 assert.equal(a.length,9396)
 assert.equal(new Set(a.map(r=>r.row[1])).size,a.length)
 assert.equal(a.filter(r=>r.split!=null).length,5520)
 assert.equal(g.length,25)
 assert.ok(!dosInputs(a,d[0],'split').header.includes('d_up_eV'))
 assert.ok(!dosInputs(a,d[0],'polar').header.includes('DOS_down'))
 assert.equal(joinDos([d[0],g[0],g[0]].map((r,i)=>i?a.find(z=>z.key===g[0].key).row:r),records,table)[0].lambda,null)
 for(const r of a.filter(r=>r.split!=null))close(r.split,r.row[7]-r.row[6],0.000002)
 const v=validate(g,1)
 assert.ok(v.mae>90&&v.mae<100)
})

import {properties,firstFullText,literatureTable} from '../.vitepress/theme/magnetostriction-data.mjs'
test('追加文献は本文の掲載箇所・物性定義・原単位を追跡できる',()=>{
 const added=records.filter(r=>r.ref>=firstFullText)
 const {header,values}=literatureTable()
 assert.equal(new Set(header).size,header.length)
 assert.equal(values.length,records.length)
 assert.ok(values.every(row=>row.length===header.length))
 assert.equal(values.find(row=>row[0]==='YCo')[header.indexOf('b_MPa[9]')],-.5)
 assert.equal(added.length,121)
 assert.equal(new Set(added.map(r=>r.doi)).size,31)
 for(const r of added){
  assert.ok(r.locator&&r.location.startsWith(sources[r.ref-1][1])&&r.doi.startsWith('10.'))
  assert.ok(r.tensor||Object.keys(properties).some(k=>Number.isFinite(r[k])))
 }
 const film=added.find(r=>r.b1===-1.71)
 assert.equal(film.ms,930)
 assert.equal(film.b2,-2.9)
 assert.equal(film.c11,undefined)
 assert.equal(film.assumed11,296)
 assert.equal(added.find(r=>r.formula==='YCo').tensor.b_MPa[9],-.5)
 assert.equal(added.filter(r=>r.l100!=null&&r.type==='実験').length,0)
})
test('有理二次カーネルの検証値と同一組成を除いた予測値が一致する',()=>{
 const rows=records.filter(r=>r.type==='実験'&&temperatureOK(r))
 const g=grouped(rows,'l100',table,true)
 const check=validate(g,.5,'rational')
 close(check.y[0],predict(g,g[0],.5,'rational').value)
 close(check.mae,36.91594318,1e-5)
 close(publicationCV(rows,'l100',table,true,.5,'rational').mae,49.6499079,1e-5)
})
