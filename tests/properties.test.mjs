import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {specs,matches,pareto,bounds,usable,labels} from '../.vitepress/theme/properties.mjs'
import {encode} from '../.vitepress/theme/research.mjs'
const load=k=>JSON.parse(readFileSync('data/'+k+'.json'))
for(const [name,count] of Object.entries({heusler:1081,steel:312,thermoelectric:1093,dielectric:1056})){
 test(name+' の収録範囲・欠測・表示軸・出典',()=>{
  const data=load(name)
  assert.equal(data.length,count)
  assert.equal(new Set(data.map(r=>r.row)).size,count)
  assert.ok(data.every(r=>r.formula&&specs[name].group(r)))
  for(const [,x,y] of specs[name].views){
   assert.ok(labels[x]&&labels[y])
   const sub=data.filter(r=>usable(r,x,y))
   const expected=y==='zT'?703:x==='elongation_pct'?303:count
   assert.equal(sub.length,expected)
   for(const key of [x,y]){
    const [a,b]=bounds(sub,key)
    assert.ok(a<b&&sub.every(r=>a<=r[key]&&r[key]<=b))
    const [lo,hi]=bounds([sub[0]],key)
    assert.ok(hi>lo)
   }
   const csv=encode(Object.keys(sub[0]),sub.map(Object.values),name,specs[name].processing)
   assert.ok(csv.includes('10.6084/m9.figshare.')&&!csv.includes('"NaN"'))
   assert.equal(csv.trimEnd().split('\r\n').length,expected+1)
  }
 })
}
test('組成の検索と既知の値',()=>{
 const alloy=load('heusler').find(r=>r.formula==='Co2MnSi')
 assert.equal(alloy.Nv,29)
 assert.equal(alloy.moment_muB,5)
 assert.ok(matches(alloy,'Co Mn','heusler')&&!matches(alloy,'C','heusler'))
 const steels=load('steel')
 assert.ok(steels.every(r=>r.yield_ratio===r.yield_MPa/r.UTS_MPa))
 assert.ok(matches(steels[0],'Ni Co','steel')&&!matches(steels[0],'N','steel'))
 assert.ok(load('dielectric').every(r=>r.epsilon_ionic>=0&&Math.abs(r.epsilon_static-r.epsilon_electronic-r.epsilon_ionic)<1e-7))
})
test('パレート最適な候補を全組合せで照合',()=>{
 const a=load('steel').filter(r=>r.elongation_pct!==null)
 const best=a.filter(r=>!a.some(s=>s.elongation_pct>=r.elongation_pct&&s.UTS_MPa>=r.UTS_MPa&&(s.elongation_pct>r.elongation_pct||s.UTS_MPa>r.UTS_MPa)))
 assert.deepEqual(new Set(pareto(a)),new Set(best))
})
