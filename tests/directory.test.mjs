import assert from 'node:assert/strict'
import test from 'node:test'
import {existsSync} from 'node:fs'
import {sections,papers,examples,category,filterDirectory} from '../.vitepress/theme/directory.mjs'
import {catalog} from '../.vitepress/theme/ml-data.mjs'

test('データベースの各項目に詳細ページまたは専用の解析画面がある',()=>{
 const keys=sections.flatMap(([,rows])=>rows.map(([key])=>key))
 assert.deepEqual(sections.map(s=>s[0]),['電子・熱材料','磁性材料','構造材料・合金','層状材料','熱力学・相平衡','分光・実験データ'])
 assert.deepEqual([...keys.filter(k=>!['equilibrium','stability','layered','delafossite','max-phase','mxene','tmd','ruddlesden-popper'].includes(k)),'mn','superconMatched','mpDielectric','mpElastic','mc2d','jarvis2d',...papers.map(r=>r[0])].sort(),Object.keys(catalog).sort())
 for(const key of keys){
  assert.ok(category(key))
  assert.ok(existsSync(new URL('../src/'+(key==='xafs'?'ml':key)+'.md',import.meta.url)))
 }
 assert.equal(new Set(examples.map(([key])=>key)).size,4)
 for(const [,,,source] of examples)assert.ok(keys.includes(source))
})
test('分野とキーワードを組み合わせて検索する',()=>{
 const keys=(q,f='')=>filterDirectory(f,q).flatMap(([,rows])=>rows.map(([k])=>k))
 assert.deepEqual(keys(' Ｘａｆｓ '),['xafs','xanes'])
 assert.deepEqual(keys('アモルファス 三元'),['glass'])
 assert.deepEqual(keys('状態図','構造材料・合金'),[])
 assert.deepEqual(keys('鉄鋼','構造材料・合金'),['steel','process'])
 assert.deepEqual(keys('超伝導 matminer'),['supercon'])
 assert.equal(keys('').length,29)
 assert.deepEqual(keys('','層状材料'),['layered','delafossite','max-phase','mxene','tmd','ruddlesden-popper'])
 assert.deepEqual(keys('二次元材料'),['layered'])
 assert.deepEqual(keys('デラフォサイト構造'),['delafossite'])
 assert.deepEqual(keys('ＭＡＸ相'),['max-phase'])
 assert.deepEqual(keys('MXene'),['mxene'])
 assert.deepEqual(keys('TMDC'),['tmd'])
 assert.deepEqual(keys('RP相'),['ruddlesden-popper'])
 assert.deepEqual(keys('MC2D'),['layered'])
 assert.deepEqual(keys('磁歪 FeCo'),['magnetostriction'])
})
