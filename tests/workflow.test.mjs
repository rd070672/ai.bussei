import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {arithmetic,asCsv,bounds,correlations} from '../.vitepress/theme/preprocess.mjs'
import {parseCsv} from '../.vitepress/theme/local-csv.mjs'
import {orient,experiment,convexHull} from '../.vitepress/theme/phase-tools.mjs'
import {sections,category} from '../.vitepress/theme/directory.mjs'
const load=id=>JSON.parse(readFileSync(new URL('../src/public/thermo/'+id+'.json',import.meta.url)))
test('材料データの6分類と前処理',()=>{
 assert.equal(sections.length,6)
 assert.equal(category('supercon'),'電子・熱材料')
 assert.equal(category('phase'),'熱力学・相平衡')
 assert.equal(category('xanes'),'分光・実験データ')
 assert.equal(arithmetic('1','÷','0'),'')
 assert.equal(arithmetic('','×',8),'')
 assert.equal(arithmetic(3,'−',4),-1)
 const rows=[[1,5],[2,3],['',5],[3,1],[100,null]]
 assert.deepEqual(correlations(rows,0,[0,1]),[{i:1,n:3,r:-1}])
 assert.ok(bounds(rows,0)[1]<100)
 const csv=[['formula','note'],['FeSi','a,"b"']]
 assert.deepEqual(parseCsv(asCsv(csv)),csv)
})
test('相境界と不変反応、実測値の濃度軸',()=>{
 const d={elements:['Al','Zn'],regions:[[{x:[0,1]}]],invariants:[{points:[{x:.25}]}]}
 const rev=orient(d,'Al')
 assert.deepEqual(rev.regions[0][0].x,[1,0])
 assert.equal(rev.invariants[0].points[0].x,.75)
 assert.deepEqual(orient(rev,'Zn'),d)
 assert.deepEqual(experiment('x_Al,T_K\n0.4,900','Al'),[{x:.4,t:900}])
 assert.throws(()=>experiment('x_Al,T_K\n4,900','Al'))
})
test('同組成の競合相と分解先',()=>{
 const h=convexHull([[0,0,'A'],[.5,-1,'AB'],[.25,.1,'A3B'],[.5,-.9,'AB2'],[1,0,'B']])
 assert.equal(h.vertices.length,3)
 assert.equal(h.rows[1].above,.6)
 assert.deepEqual(h.rows[1].products.map(p=>p[2]),['A','AB'])
 assert.ok(Math.abs(h.rows[3].above-.1)<1e-10)
})
test('全二元系の凸包と有限温度の相分率・質量収支',()=>{
 const data=load('binary-jarvis')
 assert.equal(Object.keys(data).length,3507)
 const mp=load('binary-mp2018')
 assert.equal(Object.keys(mp).length,2580)
 assert.equal(Object.keys(mp).filter(k=>data[k]).length,2479)
 const release=new Set()
 for(const [key,n,entries] of [['mp2026',3038,20369],['mp2026gga',3038,20278],['mp2026r2',2380,9765]]){
  const db=load('binary-'+key)
  assert.equal(Object.keys(db).length,n)
  assert.equal(Object.values(db).flat().length,entries)
  for(const [system,records] of Object.entries(db)){
   release.add(system)
   const expected=new Map(records.map(r=>[r[3],r[5]]))
   assert.equal(expected.size,records.length)
   const h=convexHull([[0,0],...records,[1,0]])
   for(const r of h.rows)if(r.id){
    assert.ok(Number.isFinite(r.above)&&r.above>=0)
    if(expected.get(r.id)!==null)assert.ok(Math.abs(r.above-expected.get(r.id))<1e-9,key+' '+r.id)
   }
  }
 }
 assert.equal(release.size,3118)
 assert.equal(new Set([...release,...Object.keys(data),...Object.keys(mp)]).size,3722)
 for(const records of [...Object.values(data),...Object.values(mp)]){
  const h=convexHull([[0,0],...records,[1,0]])
  assert.ok(h.rows.every(r=>Number.isFinite(r.above)&&r.above>=0))
  assert.equal(h.rows[0].above,0)
  assert.equal(h.rows.at(-1).above,0)
 }
 for(const [id,n] of [['Al-Zn',2871],['Al-Mg',2868],['Cu-Mg',4455],['Al-Fe',6435],['Au-Sn',4455],['Pb-Sn',7029]]){
  const d=load('eq-'+id)
  assert.equal(d.points.length,n)
  for(const [,x,g,phases] of d.points){
   assert.ok(Number.isFinite(g))
   assert.ok(Math.abs(phases.reduce((s,p)=>s+p[1],0)-1)<1e-5)
   assert.ok(Math.abs(phases.reduce((s,p)=>s+p[1]*p[2],0)-x/100)<1e-5)
  }
 }
})
