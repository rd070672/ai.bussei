import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {estimate,momentum,annotate,heat,relations,bridges,matchMaterials} from '../.vitepress/theme/topics.mjs'
const papers=JSON.parse(readFileSync('data/papers.json'))
const windows=[...new Set(papers.map(r=>r.window))].sort()
test('chemical formula matching preserves case and separate structures',()=>{
 const found=matchMaterials(['MoS₂', 'MoS_{2}', 'mos2', 'MoS22'].map((title,id)=>({title,id})),[{formula:'MoS2',material_id:1},{formula:'MoS2',material_id:2}])
 assert.deepEqual([...found[0].ids],[0,1])
 assert.equal(found[0].items.length,2)
})
test('six-month primary and cross-listed category counts',()=>{
 const primary=heat(papers,windows,true),secondary=heat(papers,windows,false)
 assert.equal(secondary.length,9)
 for(const [i,w] of windows.entries()){
  const rows=papers.filter(r=>r.window===w)
  assert.equal(primary.reduce((s,[,ns])=>s+ns[i],0),rows.length)
  for(const [c,n] of secondary)assert.equal(n[i],rows.filter(r=>r.tags.includes(c)).length)
  if(i)assert.equal(Date.parse(w)-Date.parse(papers.find(r=>r.window===windows[i-1]).until),86400000)
 }
})
test('rolling forward test and topic counts',()=>{
 const r=estimate([2,3,4,5,6,7])
 assert.equal(r.prediction,8);assert.equal(r.mae,0);assert.equal(r.baseline,1)
 const a=annotate(papers)
 const t=momentum(a,windows,'spin Hall')[0]
 assert.equal(t.count,papers.filter(r=>/spin hall/i.test(r.title)).length)
 assert.equal(momentum(a.filter(({r})=>r.window!==windows[1]),windows).length,0)
})
test('co-mention and distinct related pairs',()=>{
 const a=annotate([{title:'Graphene',id:'a',related:[['b',.42]]},{title:'Spin Hall',id:'b',related:[['a',.42]]},{title:'Spin Hall in graphene',id:'c',related:[]}])
 const g=relations(a,'graphene','spin Hall')
 assert.equal(g.edges[0].n,1)
 assert.equal(g.edges[0].exp,4/3)
 assert.equal(bridges(g,g.edges[0]).length,1)
 assert.deepEqual(bridges(g,g.edges[0]).map(e=>[e.a.id,e.b.id]),[['a','b']])
})
