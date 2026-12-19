import { test } from 'node:test'
import assert from 'node:assert/strict'
import {protocolSummary,records,measurement,sampleForm,matchesProtocol,literatureTable} from '../.vitepress/theme/magnetostriction-data.mjs'
import {parentPage,sections,analysisLink} from '../.vitepress/theme/directory.mjs'
import {catalog} from '../.vitepress/theme/ml-data.mjs'

test('試料形態と磁歪の測定法は独立に指定できる',()=>{
 for(const [ref,form,method] of [[14,'バルク','ひずみゲージ法'],[6,'薄膜','カンチレバー法'],[25,'薄膜','ひずみゲージ法'],[29,'薄膜','ひずみ印加 FMR'],[24,'バルク','ひずみゲージ法']]){
  const row=records.find(r=>r.ref===ref)
  assert.ok(matchesProtocol(row,form,method))
  assert.ok(!matchesProtocol(row,'粉末',method))
  assert.ok(!matchesProtocol(row,form,'未確認'))
 }
 const {header,values}=literatureTable()
 records.forEach((r,i)=>{
  assert.equal(values[i][header.indexOf('sample_form')],sampleForm(r))
  assert.equal(values[i][header.indexOf('magnetostriction_method')],measurement(r))
 })
 assert.equal(sampleForm({type:'実験',specimen:'単結晶'}),'未確認')
})
test('物質探索とベンチマークの階層、および収録データの解析リンク',()=>{
 assert.equal(parentPage('magnets')[0],'discovery')
 assert.equal(parentPage('layered')[0],'catalog')
 assert.equal(parentPage('generation')[0],'benchmarks')
 for(const [,rows] of sections)for(const [key] of rows){
  const url=new URL(analysisLink(key)[0],'https://ai.bussei.jp')
  if(url.pathname==='/ml'){
   assert.equal(url.searchParams.get('data'),key)
   assert.ok(Object.hasOwn(catalog,key))
   assert.ok(['rf','pca'].includes(url.searchParams.get('method')))
  }else assert.equal(url.pathname,'/'+key)
 }
})

test('実験値の分布は測定法ごとに集計し、欠損値と計算値を除く',()=>{
 const film=records.find(r=>r.ref===6)
 const rows=[5,-1,0,2,null].map(l100=>({...film,l100}))
 rows.push({...film,type:'第一原理計算',l100:200})
 assert.deepEqual(protocolSummary(rows,'l100'),[{label:'薄膜・カンチレバー法',refs:1,n:4,min:-1,median:1,max:5}])
})
