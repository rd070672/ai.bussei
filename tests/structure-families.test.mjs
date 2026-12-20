import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {analysisLink,parentPage} from '../.vitepress/theme/directory.mjs'
import {families,tmdBulk,expandMXene,initial,selectRows,series,exportRows,source,cellValue} from '../.vitepress/theme/structure-families.mjs'

const read=name=>JSON.parse(readFileSync(new URL('../.vitepress/theme/'+name+'.json',import.meta.url)))
const oxides=read('delafossite'),max=read('max-phase')

test('構造別の専用解析ページに一覧から直接アクセスできる',()=>{
 for(const name of Object.keys(families)){
  assert.equal(analysisLink(name)[0],'/'+name)
  assert.equal(parentPage(name)[0],'catalog')
 }
})
test('JARVIS 3D の構造判定と積層型別件数を保持する',()=>{
 for(const [name,rows,n,counts] of [['delafossite',oxides,66,[66,38]],['max-phase',max,86,[103,7,16]]]){
  const family=families[name]
  assert.deepEqual(family.types.map(t=>rows.filter(r=>r.kind===t).length),counts)
  assert.equal(new Set(rows.map(r=>r.formula)).size,n)
  assert.equal(new Set(rows.map(r=>r.jid)).size,counts.reduce((a,b)=>a+b))
  for(const r of rows){
   assert.match(r.jid,/^JVASP-\d+$/)
   assert.equal(r.sg,r.kind==='3R'?166:194)
   assert.ok(Math.abs(r.c/r.a-r.ratio)<1e-5)
   for(const k in family.properties)assert.ok(r[k]===null||Number.isFinite(r[k]))
   if(name==='delafossite'){
    assert.equal(r.formula,r.A+r.B+'O2')
    assert.ok(r.ao>0&&r.bo>0)
   }else{
    assert.ok(['C','N'].includes(r.X))
    assert.equal(r.formula,r.M+r.kind[0]+r.A+r.X+(r.kind==='211'?'':r.kind[2]))
    assert.ok(r.mx>0&&r.ma>0)
   }
  }
 }
 assert.ok(oxides.some(r=>r.formula==='PdCoO2'))
 assert.ok(!oxides.some(r=>r.original==='LiCoO2'))
 assert.ok(max.some(r=>r.formula==='Ti3SiC2'&&r.jid==='JVASP-21075'))
})
test('組成式・原表記・サイト・積層を組み合わせて照合する',()=>{
 const f=initial(families.delafossite)
 for(const q of ['CuAlO₂','AlCuO2'])assert.equal(selectRows(oxides,{...f,q}).length,4)
 assert.deepEqual(selectRows(oxides,{...f,q:'CuAlO2',kind:'2H'}).map(r=>r.gap),[2.088,2.088])
 const g={...initial(families['max-phase']),sites:{M:'Ti',A:'Al',X:'C'}}
 assert.deepEqual(selectRows(max,g).map(r=>r.formula),['Ti2AlC','Ti2AlC','Ti3AlC2'])
 assert.equal(selectRows(max,{...g,kind:'413'}).length,0)
})
test('軸・範囲・相関・CSVで欠測とゼロを区別する',()=>{
 const f={...initial(families['max-phase']),sort:'bulk',y:'bulk',asc:false}
 const rows=selectRows(max,f)
 assert.equal(rows.at(-1).bulk,null)
 assert.equal(oxides.filter(r=>r.elastic==='ok').length,58)
 assert.equal(max.filter(r=>r.elastic==='asymmetric').length,10)
 for(const r of [...oxides,...max]){
  assert.ok(cellValue(r,'elastic'))
  assert.equal(Number.isFinite(r.bulk),r.elastic==='ok')
  assert.equal(Number.isFinite(r.shear),r.elastic==='ok')
 }
 assert.match(cellValue(max.find(r=>r.jid==='JVASP-16891'),'elastic'),/非対称/)
 assert.equal(series(rows,'a','bulk').points.length,18)
 assert.equal(selectRows(max,{...f,yMin:0}).length,18)
 assert.equal(selectRows(oxides,{...initial(families.delafossite),yMax:0}).length,oxides.filter(r=>r.gap===0).length)
 assert.equal(series(oxides,'gap','mbj').points.length,60)
 assert.equal(series(rows,'a','a').r,1)
 assert.equal(series(rows,'sg','a').r,null)
 assert.equal(series([],'a','a').r,null)
 const exported=exportRows(rows,{jid:'ID',bulk:'K'})
 assert.equal(exported.length,max.length+1)
 assert.equal(exported.at(-1)[1],null)
 assert.ok(exported[1][2].includes(rows[0].jid))
 assert.ok(exported[1][3].includes(source))
})

test('MXgap 全726組成の積層と吸着位置を原表の行に対応付ける',()=>{
 const data=expandMXene(read('mxene')),family=families.mxene
 const configs=new Map()
 for(const [i,d] of data.entries()){
  assert.equal(d.jid,'database_full!'+(i+2))
  if(!configs.has(d.formula))configs.set(d.formula,new Set())
  configs.get(d.formula).add(d.kind+'-'+d.hollow)
  for(const key in family.properties)assert.ok(Number.isFinite(d[key]))
 }
 assert.equal(data.length,4356)
 assert.equal(configs.size,726)
 for(const set of configs.values())assert.equal(set.size,6)
 const subset=selectRows(data,{...initial(family),q:'Ti₃C₂O₂'})
 assert.equal(subset.length,6)
 assert.ok(subset.every(r=>r.T==='O'&&r.pbe===0))
 assert.equal(Math.max(...subset.map(r=>r.pbe0)),1.083)
 const filtered=selectRows(data,{...initial(family),sites:{M:'Ti',X:'C',n:2,T:'OH',hollow:'H'}})
 assert.equal(filtered.length,1)
 assert.equal(filtered[0].formula,'Ti3C2(OH)2')
 const csv=exportRows(subset,{formula:'組成',jid:'行'},family)
 assert.equal(csv.length,7)
 assert.equal(csv[1][2],'https://doi.org/10.5281/zenodo.14858916')
 assert.ok(!csv.flat().join(' ').includes('JARVIS'))
})
test('TMD 単層とバルクを区別し MoS2 のギャップと出典を確認する',()=>{
 for(const [key,family,n,unique,exfol] of [['tmd',families.tmd,67,42,43],['tmd-bulk',tmdBulk,118,44,36]]){
  const rows=read(key)
  assert.equal(rows.length,n)
  assert.equal(new Set(rows.map(r=>r.formula)).size,unique)
  assert.equal(rows.filter(r=>Number.isFinite(r.exfoliation)).length,exfol)
  assert.ok(rows.every(r=>family.types.includes(r.kind)&&['S','Se','Te'].includes(r.X)))
  const subset=selectRows(rows,{...initial(family),q:'MoS2',kind:key==='tmd'?'1H':'2H'})
  assert.deepEqual(subset.map(r=>r.gap).sort(),key==='tmd'?[1.658]:[0.92,0.922,0.958])
  if(key==='tmd-bulk')assert.equal(rows.find(r=>r.jid==='JVASP-51').kind,'3R')
  if(key==='tmd')assert.ok(rows.every(r=>!('spacing' in r)))
  else assert.ok(rows.every(r=>r.separation>0&&Math.abs(r.spacing-r.width-r.separation)<2e-6))
  assert.ok(exportRows(subset,{jid:'ID'},family)[1][2].includes(key==='tmd'?'6815705.v8':'6815699.v11'))
 }
})
test('RP 酸化物の積層・酸素八面体と Sr Ti 系の格子定数',()=>{
 const rows=read('ruddlesden-popper'),family=families['ruddlesden-popper']
 assert.deepEqual(family.types.map(k=>rows.filter(r=>r.kind===k).length),[64,9,2])
 assert.equal(new Set(rows.map(r=>r.formula)).size,55)
 for(const r of rows){
  assert.equal(r.sg,139)
  assert.equal(r.nat,5*Number(r.kind.at(-1))+2)
  assert.ok(Math.abs(r.apex/r.equator-r.distortion)<2e-6)
 }
 const sr=selectRows(rows,{...initial(family),sites:{A:'Sr',B:'Ti'},sort:'c'})
 assert.deepEqual(sr.map(r=>r.formula),['Sr2TiO4','Sr3Ti2O7','Sr4Ti3O10'])
 assert.deepEqual(sr.map(r=>r.c.toFixed(2)),['12.65','20.45','28.30'])
})
