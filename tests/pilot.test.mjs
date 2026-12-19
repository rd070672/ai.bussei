import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync(new URL('../.vitepress/theme/pilot-results.json',import.meta.url)))
test('自動比較は学習内のMAE順で最終評価を分離する',()=>{
 assert.equal(data.comparison.length,14)
 for(const r of data.comparison){
  assert.equal(new Set(r.scores.map(s=>s.model)).size,6)
  assert.equal(r.selected,r.scores[0].model)
  assert.ok(r.scores.every((s,i)=>Number.isFinite(s.mae)&&(!i||r.scores[i-1].mae<=s.mae)))
  assert.ok(r.test>=2&&r.train+r.test<=5000)
  assert.ok(Number.isFinite(r.hold.r2)&&Number.isFinite(r.rf.mae))
 }
})
test('非晶質形成の組成・予測値・実測数を照合する',()=>{
 for(const s of data.glass.systems){
  let count=0
  for(const [a,b,c,p,q,am,n] of s.points){
   assert.ok(Math.abs(a+b+c-100)<.11)
   assert.ok(p>=0&&p<=1&&q>=0&&q<=1&&am>=0&&am<=n)
   count+=n
  }
  assert.equal(count,s.n)
 }
})
test('Isomapで分断時は座標を返さず、連結時は全試料が対応する',()=>{
 for(const s of data.spectra){
  assert.equal(s.names.length,s.edge.length)
  for(const m of s.maps){
   assert.equal(m.xy.length,m.score===null?0:s.names.length)
   assert.ok(m.xy.every(a=>a.length===2&&a.every(Number.isFinite)))
   assert.ok(m.score===null||m.score>=0&&m.score<=1)
  }
 }
})
test('探索開始条件を揃え、既評価候補を再選択しない',()=>{
 for(const b of data.bayes){
  const first=b.trace[0][1].slice(0,10)
  for(const [,trial] of b.trace){
   assert.deepEqual(trial.slice(0,10),first)
   assert.equal(new Set(trial.map(p=>p[0])).size,30)
  }
  for(const r of b.results){
   assert.equal(r.mean.length,21)
   assert.equal(r.mean[0],b.results[0].mean[0])
   assert.ok(r.mean.every((v,i)=>!i||(v-r.mean[i-1])*b.direction>=-1e-8))
   assert.ok(r.top.every((n,i)=>n>=0&&n<=r.hits[i]&&r.hits[i]<=100&&(!i||n>=r.top[i-1])))
  }
 }
})
