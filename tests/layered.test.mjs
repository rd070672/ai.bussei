import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('JARVIS snapshot preserves missing values and identifiers',()=>{
 const rows=JSON.parse(readFileSync(new URL('../.vitepress/theme/layered.json',import.meta.url)))
 assert.equal(new Set(rows.map(r=>r[0])).size,1103)
 assert.equal(rows.filter(r=>r[5]===null).length,355)
 assert.ok(rows.every(r=>[4,6,7].every(k=>Number.isFinite(r[k]))))
})
test('MC2D optimized UUIDs, units, missingness and distinct MoS2 structures',()=>{
 const data=JSON.parse(readFileSync(new URL('../.vitepress/theme/mc2d.json',import.meta.url)))
 assert.equal(data.length,2742)
 assert.equal(new Set(data.map(r=>r[0])).size,2742)
 assert.deepEqual([4,5,6].map(j=>data.filter(r=>Number.isFinite(r[j])).length),[1583,2529,2261])
 assert.equal(new Set(data.filter(r=>r[1]==='MoS2').map(r=>r[3])).size,2)
 assert.ok(Math.abs(data.find(r=>r[0]==='47df4485-5c81-4597-921b-70f06df6a848')[5]-14.9816350662)<1e-8)
})
