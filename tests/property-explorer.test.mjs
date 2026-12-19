import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {analyze} from '../.vitepress/theme/ml-math.mjs'
import {corr,ranks,columns,labels} from '../.vitepress/theme/property-math.mjs'
import {frontier,catalog,db} from '../.vitepress/theme/property-meta.mjs'
const read=s=>JSON.parse(gunzipSync(readFileSync('data/lab/prop-'+s+'.json.gz')))
const table=read('elements')
test('elemental descriptors and tied ranks',()=>{
 assert.equal(labels(table).length,250)
 const c=columns(['Fe2O3','AlFe','Fe'],[0,1,2,3,4,5,132+25],table)
 assert.deepEqual(c.map(x=>+x[0].toFixed(5)),[8,26,18,15.2,8.64,8,.4])
 assert.equal(c[5][1],13)
 const [dec]=columns(['LaFe11.4Si1.6','La5Fe57Si8'],[3],table)
 assert.ok(Math.abs(dec[0]-dec[1])<1e-10)
 assert.deepEqual([...ranks([0,2,0,3])],[1.5,3,1.5,4])
 assert.equal(corr([2,1],[1,2]),-1)
 assert.equal(corr([1,1],[1,2]),null)
})
test('Pareto ties, stability and minimizing thermal hysteresis',()=>{
 const p=[[2,3,2],[2,3,2],[1,3,2],[3,2,1],[2,3,5]]
 assert.deepEqual([...frontier(p)].sort(),[0,1,3])
 assert.deepEqual([...frontier(p,true)],[2,3])
})
for(const method of ['elastic','pls','gam']){
 test(method+' grouped holdout, additive explanation and no evaluation leakage',()=>{
  const X=Array.from({length:120},(_,i)=>[i%60,i%13,1]),groups=X.map(x=>x[0])
  const y=X.map(x=>2*x[0]-x[1]+5)
  const opt={method,X,y,groups,seed:42,alpha:.001,ratio:.5,components:2,knots:6}
  const result=analyze(opt)
  assert.ok(result.r2>.97)
  assert.ok(result.R>.98)
  assert.equal(result.train+result.pred.length,X.length)
  result.ids.forEach((id,i)=>{
   assert.ok(result.ids.includes((id+60)%120))
   assert.ok(Math.abs(result.contributions[i].reduce((s,v)=>s+v,result.base)-result.pred[i])<1e-7)
  })
  const changed=analyze({...opt,y:y.map((v,i)=>result.ids.includes(i)?0:v)})
  assert.deepEqual(changed.pred,result.pred)
  assert.equal(changed.R,null)
 })
}
test('all observed properties have sources, finite values, usable features and groups',()=>{
 const counts=[]
 for(const [key,spec] of Object.entries(catalog)){
  const rows=read(key)
  assert.ok(rows.length>=100)
  const src=new Set(spec[2].split(' '))
  assert.ok(rows.every(([f,y,s,id,,,c])=>f&&Number.isFinite(y)&&db[s]&&src.has(s)&&id&&c))
  const mean=columns(rows.map(r=>r[6]),[3],table)[0]
  assert.ok(mean.every(Number.isFinite))
  counts.push(rows.length)
 }
 assert.equal(counts.length,10)
})
