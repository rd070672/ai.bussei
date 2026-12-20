import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {analysisLink,parentPage} from '../.vitepress/theme/directory.mjs'
import {families,initial,selectRows,series,exportRows,source,cellValue} from '../.vitepress/theme/structure-families.mjs'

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
