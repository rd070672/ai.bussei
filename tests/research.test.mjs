import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {encode,average,glassMap,predict,trend,phaseRows,unique} from '../.vitepress/theme/research.mjs'
import {parseCsv} from '../.vitepress/theme/local-csv.mjs'
const read=k=>JSON.parse(readFileSync('data/'+k+'.json'))

test('論文 ID、類似度、主分類、週別集計、重複を確認',()=>{
 const data=read('papers')
 const ids=new Set(data.map(r=>r.id))
 assert.equal(ids.size,data.length)
 assert.ok(data.length>5000)
 assert.equal(new Set(data.map(r=>r.window)).size,6)
 assert.equal(new Set(data.map(r=>r.cluster)).size,16)
 assert.equal(unique(data.map(r=>r.id.split('v')[0])).length,data.length)
 for(const r of data){
  assert.ok(r.window<=r.date&&r.date<=r.until)
  assert.ok(r.svd.length===2&&r.svd.every(Number.isFinite))
  assert.ok(Number.isInteger(r.cluster)&&r.cluster>=0&&r.cluster<16)
  assert.ok(Number.isFinite(r.x)&&Number.isFinite(r.y))
  assert.ok(/^\d{4}\.\d{4,5}v\d+$/.test(r.id)&&r.tags.includes(r.category))
  assert.ok(r.tags.some(c=>c.startsWith('cond-mat.')))
  assert.ok(r.title&&r.words.length&&!r.summary)
  assert.equal(r.related.length,5)
  for(const [id,s] of r.related)assert.ok(id!==r.id&&ids.has(id)&&s>=0&&s<=1)
 }
 const sub=data.filter(r=>r.category==='cond-mat.mtrl-sci')
 const weeks=trend(data,sub)
 assert.equal(weeks.reduce((n,r)=>n+r[1],0),sub.length)
 assert.equal(weeks.reduce((n,r)=>n+r[2],0),data.length)
 assert.ok(weeks.every(r=>r[3]<=1&&r[3]>=0))
})
test('相図の収録範囲、各相境界の座標、Ag-Cu の不変反応',()=>{
 const data=JSON.parse(gunzipSync(readFileSync('data/diagrams.json.gz')))
 assert.equal(unique(data.map(d=>d.tdb)).length,2717)
 assert.equal(unique(data.map(d=>d.elements.join('-'))).length,1233)
 for(const d of data){
  assert.ok(d.regions.length&&d.original_source.citation)
  for(const pair of d.regions)for(const r of pair){
   assert.equal(r.x.length,r.T.length)
   assert.ok(r.T.every(v=>Number.isFinite(v)&&v>0)&&r.x.every(x=>x>=0&&x<=1))
  }
  for(const r of d.invariants)assert.ok(Number.isFinite(r.T)&&r.points.every(p=>p.x>=0&&p.x<=1))
 }
 const d=data.find(d=>d.tdb==='AgCu-00Moo.tdb')
 const eq=phaseRows(d,'LIQUID').find(r=>r[3]==='invariant'&&r[6]==='LIQUID')
 assert.equal(eq[7],0.40254);assert.equal(eq[8],1052.28)
})
test('組成の異常行を識別し近傍のない組成での推定を抑止',()=>{
 const data=read('glass'),a=data.filter(r=>r[4]==='ok')
 assert.equal(data.length,7191);assert.equal(a.length,7183)
 assert.equal(unique(a.map(r=>r[5])).length,313)
 const g=a.filter(r=>r[5]==='B-Fe-Si'&&r[3]==='meltspin')
 assert.equal(glassMap(g.slice(0,4)).length,0)
 const predictions=glassMap(g)
 assert.equal(predictions.length,168)
 for(const [x,y,z,p,n,d] of predictions)assert.ok(x+y+z===100&&p>=0&&p<=1&&n>=5&&d<=12)
})
test('保磁力の留保試料の値を変更してもその予測値は変化しない',()=>{
 const rows=read('composites'),results=predict(rows)
 assert.equal(rows.length,274)
 assert.equal(unique(rows.map(r=>r.slice(1,6).join('|'))).length,274)
 const mae=k=>average(results.map(r=>Math.abs(r[7]-r[k])))
 assert.equal(mae(11).toFixed(2),'48.99')
 assert.equal(mae(12).toFixed(2),'98.31')
 rows[0][7]=1e6
 assert.equal(predict(rows)[0][11],results[0][11])
})
test('軟磁性薄帯の測定法別件数と欠損値',()=>{
 const r=read('ribbons')
 assert.equal(r.length,4291)
 assert.equal(r.filter(a=>a[2]===null&&a[6]===null).length,3204)
 assert.ok(r.every(a=>a[3]>0&&a.slice(3,6).every(Number.isFinite)))
})
test('CSVの引用符、カンマ、改行、欠損、式の無効化、ライセンス',()=>{
 const csv=encode(['A','B','C'],[['a,b"\nc',null,-1],[' =1+2','日本語','-3.5']],'phase','selected')
 const r=parseCsv(csv)
 assert.deepEqual(r[1].slice(0,3),['a,b"\nc','', '-1'])
 assert.equal(r[2][0],"' =1+2");assert.equal(r[2][2],'-3.5')
 assert.match(r[2][5],/creativecommons/)
 assert.throws(()=>parseCsv('x,y\nz'))
 assert.throws(()=>parseCsv('x,y\nz,"t'))
})
