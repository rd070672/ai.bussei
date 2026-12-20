import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {catalog,db,pairedIds,credit} from '../.vitepress/theme/property-meta.mjs'
import {expandMXene} from '../.vitepress/theme/structure-families.mjs'

const read=file=>JSON.parse(readFileSync('.vitepress/theme/'+file+'.json'))
const gzip=file=>JSON.parse(gunzipSync(readFileSync('data/'+file+'.json.gz')))
const extra=gzip('property-additions')

test('追加した物性は旧版と計算法ごとに ID と構造を照合し、同じものを二重計上しない',()=>{
 for(const [key,n] of [['gap',31741],['moment',18242]]){
  assert.equal(extra[key].length,n)
  const ids=new Set(),hashes=new Set()
  for(const r of gzip('lab/prop-'+key)){
   if(['jg','mb','jm'].includes(r[2])){
    ids.add(r[2]+r[3]);hashes.add(r[2]+r[7][0])
   }
  }
  for(const [formula,value,src,id,,,composition,detail] of extra[key]){
   assert.ok(db[src]&&catalog[key][2].split(' ').includes(src))
   assert.ok(credit(src).includes('creativecommons.org/licenses/by/4.0/'))
   assert.ok(formula&&composition&&id&&Number.isFinite(value))
   if(!src.endsWith('25'))continue
   const prefix=src.slice(0,-2)
   assert.ok(!ids.has(prefix+id)&&!hashes.has(prefix+detail[0]))
   ids.add(prefix+id);hashes.add(prefix+detail[0])
  }
 }
})
test('同一シート行・同一材料 ID と組成のみの比較を区別する',()=>{
 assert.ok(pairedIds('mxpbe','mxpbe0')&&pairedIds('hs2d','jg2d'))
 assert.ok(!pairedIds('jg2d','jg')&&!pairedIds('mc2','mxpbe'))
 const mx=extra.gap.filter(r=>r[2].startsWith('mx'))
 assert.equal(new Set(mx.map(r=>r[3])).size,4356)
 assert.equal(mx.length,8712)
 assert.equal(mx.find(r=>r[0]==='Ti3C2(OH)2')[6],'C2H2O2Ti3')
 assert.deepEqual(extra.gap.filter(r=>r[3]==='JVASP-664').map(r=>r[1]),[1.658,2.36])
})
test('La 系の不整合なギャップと MC2D の未確定の化学式は補完しない',()=>{
 const la=expandMXene(read('mxene-la')),mc=read('mc2d-extracted')
 assert.equal(la.length,396)
 assert.equal(la.filter(d=>d.T==='O2H2').length,36)
 assert.ok(la.every(d=>d.M==='La'&&d.jid.startsWith('database_La!')&&!('pbe0' in d)&&!('pbe' in d)))
 assert.equal(mc.length,336)
 assert.equal(mc.filter(r=>!r[2]).length,328)
 assert.ok(mc.every(r=>r[1]&&Number.isFinite(r[7])))
 assert.deepEqual([9,10].map(i=>read('layered').filter(r=>Number.isFinite(r[i])).length),[246,54])
})
