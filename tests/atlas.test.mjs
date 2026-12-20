import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { mix, normalize, derivative, inputTable } from '../.vitepress/theme/measure.mjs'
import { drude, harmonics, orbit } from '../.vitepress/theme/transport.mjs'
import { sample, range } from '../.vitepress/theme/atlas.mjs'

const file = name => readFileSync(new URL('../data/' + name, import.meta.url))
const read = name => JSON.parse(gunzipSync(file('lab/' + name + '.json.gz')))
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8, a+' != '+b)

test('MagNet complete partitions, held-out predictions and measured cycles',()=>{
 const index=read('core')
 assert.equal(index.length,45)
 const ids=new Set(), materials=new Set()
 let loops=0
 for(const [m,,key,count,n] of index){
  const rows=read(key)
  assert.equal(rows.length,count)
  assert.equal(rows.filter(r=>r[9]).length,n)
  for(const [i,r] of rows.entries()){
   ids.add(r[0])
   assert.ok(r[5]>0 && r[1]>0 && r[2]>0)
   if(i%5===0)assert.ok(r[6]>0)
   else assert.equal(r[6],null)
   if(r[9]){
    assert.equal(r[9].length,256)
    assert.ok(r[9].every(([b,h])=>Number.isFinite(b+h)))
    materials.add(m)
    loops++
   }
  }
 }
 assert.equal(ids.size,724913)
 assert.equal(materials.size,15)
 assert.equal(loops,153)
})

test('NovoMag projection retains rows with missing anisotropy',()=>{
 const data=read('magnets')
 assert.equal(data.length,3826)
 assert.equal(data.filter(r=>Number.isFinite(r[3])).length,1061)
 assert.ok(data.every(r=>r.slice(12).every(Number.isFinite)))
 assert.equal(sample(data).length,1500)
 assert.deepEqual(range([]),[0,1])
})

test('XANES normalization, derivative, mixing and invalid input',()=>{
 const scans=read('xanes')
 assert.equal(scans.length,35)
 for(const [el,,,start,y,raw] of scans){
  const grid=y.map((_,i)=>start+i*.5)
  assert.equal(grid.at(-1),el==='Fe'?7159:6589)
  const z=normalize(grid.map((x,i)=>[x,raw[i]]),grid)
  assert.ok(z.every((v,i)=>Math.abs(y[i]-v)<.001))
 }
 assert.deepEqual(derivative([1,2,3]),[2,2,2])
 near(mix([.4,.6],[1,0],[0,1]).f,.4)
 assert.equal(mix([0],[1],[1]),null)
 assert.equal(mix([2],[1],[0]).f,1)
 assert.throws(()=>normalize([[1,2],[1,4]],[1,2]))
 assert.throws(()=>inputTable('E,y\n1,2\n2,\n3,4',2))
})

test('Zr44Cu56 species, radial bins and icosahedron counts',()=>{
 const data=read('glassmd')
 assert.equal(data.length,40)
 for(const [key,,,,gr,cn,ico] of data){
  const atoms=read('glassmd-'+key)
  assert.equal(atoms.length,2000)
  assert.equal(atoms.filter(a=>a[1]===1).length,880)
  assert.equal(atoms.filter(a=>a[6]).length,ico)
  near(atoms.reduce((s,a)=>s+a[5],0)/2000,cn)
  assert.ok(gr.length===4&&gr.every(g=>g.length===160&&g.every(x=>x>=0)))
 }
})

test('Coating measurements joined by material name',()=>{
 const data=read('coatings')
 assert.equal(data.length,24)
 for(const [,name] of data.filter(d=>d[0]==='c')){
  const loss=data.find(d=>d[0]==='f'&&d[1]===name)[2]
  assert.ok(loss.find(([x])=>x===50)[1]>0)
 }
})

test('Steel provenance and measurement selection',()=>{
 const rows=read('process')
 assert.equal(rows.length,18663)
 assert.equal(rows.filter(r=>r[5]==='measured_this_work').length,14901)
 assert.ok(rows.every(r=>r[18]&&r[19]>1900))
})

test('Transport measurements, Hall sign, compensation and angular harmonics',()=>{
 const raw=read('transport')
 assert.equal(raw.length,3810)
 assert.equal(new Set(raw.map(r=>r[0])).size,9)
 const one=drude(1,0,100,500)
 near(one[0][1],one[90][1])
 near(one[100][2],-1e8/(1.602176634e-19*1e25))
 const two=drude(1,1,500,500)
 near(two[180][2],0)
 near(two[180][1]/two[90][1],1+(.05*9)**2)
 const h=harmonics(Array.from({length:180},(_,i)=>[2*i,4*Math.cos(i*Math.PI/45)+1.5*Math.sin(i*Math.PI/22.5)]))
 near(h[1][3],4)
 near(h[3][3],1.5)
 assert.throws(()=>harmonics([[0,1],[180,1]]))
})

test('Ellipsoid central sections and Onsager frequency',()=>{
 near(orbit(.1,.2,.3,0)[1],Math.PI*.1*.2)
 near(orbit(.1,.2,.3,90)[1],Math.PI*.3*.2)
 near(orbit(.1,.1,.1,43)[2],orbit(.1,.1,.1,0)[2])
 near(orbit(.1,.1,.1,0)[2],329.1059782738038)
})

test('arXiv annual counts have complete independent denominators',()=>{
 const history=JSON.parse(file('history.json'))
 const terms=JSON.parse(readFileSync(new URL('../.vitepress/theme/trend-terms.json',import.meta.url)))
 assert.equal(terms.length,20)
 for(const i of [0,1])assert.equal(new Set(terms.map(t=>t[i])).size,20)
 const topics=['all',...terms.map(([term])=>term)]
 assert.equal(history.length,10*topics.length)
 for(let y=2016;y<=2025;y++){
  const rows=history.filter(r=>r[0]===y)
  const total=rows.find(r=>r[1]==='all')[2]
  assert.deepEqual(rows.map(r=>r[1]),topics)
  assert.ok(rows.every(r=>Number.isFinite(Date.parse(r[3]))))
  assert.ok(total>5000&&rows.every(r=>Number.isInteger(r[2])&&r[2]>=0&&r[2]<=total))
 }
})
