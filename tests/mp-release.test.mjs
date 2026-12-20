import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {preset,describe,prepare} from '../.vitepress/theme/ml-data.mjs'
import {mpTables,fieldNames} from '../.vitepress/theme/mp-tables.mjs'
import {sources} from '../.vitepress/theme/research.mjs'
const get=k=>['jarvis2d','mc2d'].includes(k)?
 JSON.parse(readFileSync('.vitepress/theme/'+(k==='jarvis2d'?'layered':k)+'.json')):
 JSON.parse(gunzipSync(readFileSync('data/lab/'+k+'.json.gz')))
for(const [id,count] of Object.entries({mpDielectric:7332,mpElastic:12199,piezo:3320,'magnetic-order':11975,mc2d:2742,jarvis2d:1103})){
 test(id+' 収録範囲・説明変数・出典',async()=>{
  const t=await preset(id,get)
  assert.equal(t.rows.length,count)
  assert.equal(new Set(t.rows.map(r=>r[0])).size,count)
  assert.ok(t.rows.every(r=>r.length===t.header.length))
  assert.ok(sources[id][1])
  const d=describe(t)
  assert.ok(d.features.length>=2)
  assert.ok(prepare(t,d.features,d.target,d.group).X.length>50)
  if(mpTables[id]){
   assert.equal(t.header[d.target],mpTables[id].target)
   assert.ok(d.features.every(i=>i<9))
   assert.ok(t.header.slice(2).every(k=>fieldNames[k]))
   assert.ok(t.rows.every(r=>Number.isFinite(r[d.target])))
  }
 })
}
