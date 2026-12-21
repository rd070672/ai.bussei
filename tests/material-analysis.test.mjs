import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {describeFormula,makeTable} from '../.vitepress/theme/descriptors.mjs'
import {pareto,steelCandidates,rank} from '../.vitepress/theme/design.mjs'
import {threshold,segment,demo} from '../.vitepress/theme/micrograph.mjs'
import scores from '../.vitepress/theme/comparisons.json' with {type:'json'}
test('FeNi と多元系の原子分率、欠損、無効行',()=>{
 const a=describeFormula('FeNi')
 assert.ok(Math.abs(a[1]-8.314462618*Math.log(2))<1e-9)
 assert.equal(a[6],9)
 assert.deepEqual(a,describeFormula('Fe0.5Ni0.5'))
 assert.equal(describeFormula('Fe')[3],0)
 assert.equal(describeFormula('He')[4],null)
 assert.equal(describeFormula('CoCrFeMnNi')[6],8)
 for(const s of ['Fe0','Xx','Fe(-1)','Fe1/3','1Fe','Fe..','Fe()','Fe(Co','Fe)Co','Fe(Cu)0','(Xx)2','(Fe)2.0.5','CuSO4·5H2O'])assert.throws(()=>describeFormula(s))
 const r=makeTable('formula,y\nFe78Si9B13,8\nCa(OH)2,4\nCa(OH,7')
 assert.equal(r.valid[0][1],'8')
 assert.deepEqual(r.valid[1].slice(0,2),['Ca(OH)2','4'])
 assert.deepEqual(r.valid[1].slice(2),describeFormula('CaO2H2'))
 assert.equal(r.bad.length,1)
})
test('永久磁石の組成式の括弧を展開し、元の組成式と測定値を残す',()=>{
 for(const [grouped,expanded] of [['Al3(Co10B3)2','Al3Co20B6'],['Y(CoSi)2','YCo2Si2'],['Fe(Co(FeNi)2)3','Fe7Co3Ni6'],['(Fe0.5Co0.5)2Si','FeCoSi']]){
  assert.deepEqual(describeFormula(grouped),describeFormula(expanded))
 }
 // CI runs before the site build expands the data into src/public/data.
 const elements=JSON.parse(gunzipSync(readFileSync(new URL('../data/lab/prop-elements.json.gz',import.meta.url))))
 const result=makeTable('formula,J_T\nAl3(Co10B3)2,1.23\nAl3Co20B6,1.23',elements)
 assert.deepEqual(result.bad,[])
 assert.equal(result.head.length,153)
 assert.deepEqual(result.valid[0].slice(0,2),['Al3(Co10B3)2','1.23'])
 assert.deepEqual(result.valid[0].slice(2),result.valid[1].slice(2))
})
test('パレート候補を全探索で照合し、同値を維持',()=>{
 const rows=Array.from({length:100},(_,id)=>({id,x:id%7,y:Math.floor(id/4)%8}))
 for(const dx of [-1,1])for(const dy of [-1,1]){
  const truth=rows.filter(p=>!rows.some(q=>dx*(q.x-p.x)>=0&&dy*(q.y-p.y)>=0&&(q.x!==p.x||q.y!==p.y)))
  assert.deepEqual(pareto(rows,dx,dy),new Set(truth.map(r=>r.id)))
  const a=rank(rows,dx,dy,3,4,.4)
  assert.ok(a[0].hit&&a.every(r=>r.hit===(r.gap===0)))
 }
})
test('鋼の候補に既存点や測定値の列を含めない',()=>{
 const data=JSON.parse(readFileSync('data/steel.json'))
 const {base,columns,extra,mae}=steelCandidates(data)
 assert.equal(columns.length,13)
 assert.equal(data.length,312)
 assert.equal(data.filter(r=>!Number.isFinite(r.elongation_pct)).length,9)
 assert.equal(base.length,303)
 assert.ok(mae.x>0&&mae.y>0)
 const known=new Set(data.map(r=>columns.map(k=>r[k]).map(n=>n.toFixed(7)).join()))
 assert.ok(extra.length>0&&extra.every(r=>r.nearest>0&&Number.isFinite(r.x+r.y)&&!known.has(r.v.map(n=>n.toFixed(7)).join())))
})
test('2×2 正方形の面積と境界の方向、反転率',()=>{
 const a=new Uint8Array(16)
 for(const i of [5,6,9,10])a[i]=255
 const b=a.slice();b[5]=0
 const r=segment(a,4,4,{min:1,edges:true,scale:2,cut:threshold(a)},b)
 assert.equal(r.area,16)
 assert.equal(r.fraction,.25)
 assert.equal(r.change,1/16)
 assert.equal(r.widthX,6)
 assert.equal(r.widthY,6)
 assert.equal(r.wall,.25)
 assert.ok(Math.abs(r.mean-8/Math.sqrt(Math.PI))<1e-10)
 assert.throws(()=>threshold(b.fill(0)))
 const img=demo(false)
 assert.equal(segment(img.gray,img.w,img.h,{min:10,edges:true,scale:1,cut:threshold(img.gray)}).rows.length,48)
})
test('公式スナップショットの件数、識別子、原表の丸めを検査',()=>{
 assert.equal(scores.mlip.length,71)
 assert.equal(scores.generation.length,40)
 for(const m of scores.mlip){
  assert.equal(m.n,215488)
  assert.ok(m.source.includes(scores.rev))
  assert.ok(Math.abs(2*m.precision*m.recall/(m.precision+m.recall)-m.f1)<.0011)
 }
 for(const g of scores.generation){
  assert.ok(g.n>0&&g.training)
  assert.ok(Math.abs(100*g.count/g.n-g.sun)<.0001)
  assert.ok(Math.abs(100*(g.count+g.msunCount)/g.n-g.combined)<.0001)
 }
 assert.equal(scores.generation.find(g=>g.name==='MatterGen2').count,72)
 assert.deepEqual(scores.generation.filter(g=>g.name==='Chemeleon2').map(r=>r.msunCount).sort((a,b)=>a-b),[558,1523])

})
