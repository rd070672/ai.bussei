import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {analyze} from '../scripts/analysis.mjs'
import {matches,neighbors,csv,system} from '../.vitepress/theme/materials.mjs'
const raw=JSON.parse(readFileSync('data/elastic-2015.json','utf8'))
const db=analyze(raw),rows=db.records,fe=rows.find(r=>r.material_id==='mp-13')
test('原典のFeの値と空間群、分類の再現性',()=>{
  assert.equal(rows.length,1181)
  assert.equal(fe.formula,'Fe')
  assert.equal(system(fe.space_group),'立方晶系')
  assert.equal(fe.K_VRH,182.459240802)
  assert.equal(fe.G_VRH,73.6079762943)
  assert.equal(new Set(rows.map(r=>r.cluster)).size,4)
  assert.deepEqual(analyze(raw),db)
})
test('元素と組成式の検索',()=>{
  assert.equal(rows.filter(r=>matches(r,'Fe')).length,67)
  assert.equal(rows.filter(r=>matches(r,'ＳｉＣ')).length,2)
  assert.equal(rows.filter(r=>matches(r,'mp-13')).length,1)
  assert.equal(matches({formula:'CoSi'},'C'),false)
  assert.equal(matches({formula:'Fe3Si'},'Fe Si'),true)
})
test('類似材料の重複と距離、CSVの行数',()=>{
  const n=neighbors(fe,db)
  assert.equal(n.length,5)
  assert.ok(n.every(({record,distance},i)=>record!==fe&&distance>0&&(!i||distance>=n[i-1].distance)))
  assert.equal(csv(rows).trim().split('\n').length,1182)
})
