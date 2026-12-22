import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {strFromU8,unzipSync} from 'fflate'
import {elasticDataset} from '../.vitepress/elastic-datasets.mjs'
import {release,selectRecords} from '../.vitepress/magnetostriction-release.mjs'
import {records,rights,sources,literatureTable} from '../.vitepress/theme/magnetostriction-public.mjs'
import {archive,sourceText} from '../.vitepress/theme/source-archive.mjs'
import {hasSourceArchive,stage,consume} from '../.vitepress/theme/ml-share.mjs'
import {encode} from '../.vitepress/theme/research.mjs'

test('公開フォルダに解析用のスクリプトやノートブックを置かない',()=>{
 const files=readdirSync('src/public',{recursive:true})
 assert.deepEqual(files.filter(f=>/\.(?:py|ipynb|cjs|map)$/i.test(f)),[])
})

test('公開用データと利用条件台帳が一致し、未確認の文献を除外',()=>{
 assert.deepEqual(JSON.parse(readFileSync('data/magnetostriction-public.json')),JSON.parse(JSON.stringify(release)))
 assert.equal(records.length,75)
 assert.equal(new Set(records.map(r=>r.ref)).size,17)
 assert.equal(rights.length,54)
 for(const r of records){
  const source=rights[r.ref-1]
  assert.ok(source.count>0)
  assert.ok(!source.license.includes('nc'))
  if(source.decision==='calculations')assert.match(r.type,/計算/)
 }
 assert.throws(()=>selectRecords(records,sources,rights.slice(1)))
 const invalid=structuredClone(rights)
 invalid[2].license='https://creativecommons.org/licenses/by-nc/4.0/'
 assert.throws(()=>selectRecords(records,sources,invalid))
 assert.throws(()=>sourceText('magnetostriction','data.csv',1,'',[1]))
 assert.throws(()=>sourceText('magnetostriction','data.csv',1,''))
})
test('磁歪の抽出結果と出典を同梱し、他の文献を含めない',()=>{
 const chosen=records.filter(r=>r.ref===27)
 const {header,values}=literatureTable(chosen)
 const csv=encode(header,values,'magnetostriction-library')
 const zip=unzipSync(archive('magnetostriction-library','data.csv',csv,values.length,'filtered',chosen.map(r=>r.ref)))
 assert.deepEqual(Object.keys(zip),['data.csv','SOURCES.txt'])
 assert.equal(strFromU8(zip['data.csv']),csv.slice(1))
 const text=strFromU8(zip['SOURCES.txt'])
 assert.ok(text.includes(rights[26].url)&&text.includes(rights[26].license)&&text.includes(rights[26].doi))
 assert.ok(!text.includes(rights[27].url))
 assert.match(text,/Data rows   5/)
})
test('分光データと電子状態の出典・処理を区別',()=>{
 for(const [key,doi] of [['xafs','zenodo.17356346'],['xanes','zenodo.22554443'],['mn','zenodo.22554443'],['full-cubic-dos','nims.5794']]){
  const note=sourceText(key,'data.csv',82,'phase-1')
  assert.ok(note.includes(doi)&&note.includes('CC BY 4.0')&&note.includes('phase-1'))
  if(key==='xanes')assert.match(note,/does not cover measurements supplied by the user/)
 }
})
test('弾性特性は版別のURL・件数・ダウンロード先を表示',()=>{
 for(const en of [false,true])for(const [id,count,file] of [['elastic',12196,'mpElastic.json'],['elastic-2015',1181,'elastic.csv']]){
  const schema=elasticDataset(id+'.md',en)
  assert.equal(schema.url,'https://ai.bussei.jp/'+(en?'en/':'')+id)
  assert.equal(schema.additionalProperty.value,count)
  assert.equal(schema.distribution[0].contentUrl,'https://ai.bussei.jp/data/'+file)
  assert.ok(schema.description.includes(count.toLocaleString('en-US')))
 }
})

test('記述子から学習に渡すときも解析方式と出典を独立に保持',()=>{
 for(const id of ['magnetostriction','xafs','xanes','mn'])assert.ok(hasSourceArchive(id))
 assert.ok(!hasSourceArchive('local'))
 stage('descriptor',['formula'],[['Fe']],'','descriptors',[3],'magnetostriction')
 const data=consume()
 assert.equal(data.key,'descriptor')
 assert.equal(data.sourceKey,'magnetostriction')
 assert.deepEqual(data.sourceRefs,[3])
 assert.ok(!consume())
})
