import { readFileSync, writeFileSync, mkdirSync,copyFileSync,readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { existsSync } from 'node:fs'
import { analyze } from '../scripts/analysis.mjs'
import { release } from './magnetostriction-release.mjs'
import {mpLabel,mpTables} from './theme/mp-tables.mjs'
import { encode } from './theme/research.mjs'
import { csv } from './theme/materials.mjs'
const source = JSON.parse(readFileSync('data/elastic-2015.json','utf8'))
const database = analyze(source)
const dir = 'src/public/data/'
mkdirSync(dir,{recursive:true})
for(const [id,file] of [['jarvis2d','layered'],['mc2d','mc2d']])copyFileSync('.vitepress/theme/'+file+'.json',dir+id+'.json')
writeFileSync('data/magnetostriction-public.json',JSON.stringify(release)+'\n')
const {literatureTable}=await import('./theme/magnetostriction-public.mjs')
const literature=literatureTable()
const {archive}=await import('./theme/source-archive.mjs')
const screening=readFileSync('src/public/magnetostriction-screening.csv','utf8')
writeFileSync(dir+'magnetostriction-screening.zip',archive('screening','magnetostriction-screening.csv',screening,
  screening.trim().split(/\r?\n/).length-1,'Europe PMC, 2026-12-20. Deduplicated by PMCID.'))
const csvText=encode(literature.header,literature.values,'magnetostriction-library')
writeFileSync(dir+'magnetostriction.csv',csvText)
writeFileSync(dir+'magnetostriction.zip',archive('magnetostriction-library','magnetostriction.csv',csvText,
  literature.values.length,'Published literature records',release.records.map(r=>r.ref)))
// Retain the reference datasets for reproducible benchmarks. Merge only for exploration.
const additions=JSON.parse(gunzipSync(readFileSync('data/property-additions.json.gz')))
for(const file of readdirSync('data/lab').filter(f=>f.endsWith('.json.gz'))){
  const bytes=gunzipSync(readFileSync('data/lab/'+file))
  if(Object.values(mpTables).some(t=>file===t.file+'.json.gz')){
    const provenance={source:mpLabel,author:'A. Jain et al.',citation:'https://doi.org/10.1063/1.4812323',
      data:'https://registry.opendata.aws/materials-project/',terms:'https://materialsproject.org/about/terms',
      license:'https://creativecommons.org/licenses/by/4.0/',
      changes:'Bussei.jp selected BY-C records and properties, converted units and calculated derived quantities.'}
    writeFileSync(dir+file.slice(0,-3),JSON.stringify({...JSON.parse(bytes),provenance}))
    continue
  }
  const more=additions[file.match(/^prop-(gap|moment)\.json\.gz$/)?.[1]]
  writeFileSync(dir+file.slice(0,-3),more?JSON.stringify(JSON.parse(bytes).concat(more)):bytes)
}
// Keep the original Fe/Mn benchmark inputs unchanged.
writeFileSync(dir+'xanes-all.json',JSON.stringify(['xanes','xanes-extra'].flatMap(
  name=>JSON.parse(readFileSync(dir+name+'.json')))))
copyFileSync('data/history.json',dir+'history.json')
writeFileSync(dir+'elastic.json',JSON.stringify(database)+'\n')
writeFileSync(dir+'elastic.csv',csv(database.records))
for(const key of ['composites','ribbons','glass','papers','heusler','steel','thermoelectric','dielectric'])copyFileSync('data/'+key+'.json',dir+key+'.json')
const diagrams=JSON.parse(gunzipSync(readFileSync('data/diagrams.json.gz')))
const index=diagrams.map(({tdb,elements},i)=>({tdb,elements,bucket:Math.floor(i/32)}))
for(let i=0;i<diagrams.length;i+=32)writeFileSync(dir+'phase-'+(i/32)+'.json',JSON.stringify(diagrams.slice(i,i+32)))
writeFileSync(dir+'phase.json',JSON.stringify(index))
const papers=JSON.parse(readFileSync('data/papers.json'))
const folder='data/paper-archive'
const versions=[{from:papers.at(-1).window,to:papers[0].until,path:'papers.json'}]
if(existsSync(folder))for(const name of readdirSync(folder).sort().reverse()){
 if(!/^\d{4}-\d\d-\d\d_\d{4}-\d\d-\d\d\.json\.gz$/.test(name))continue
 const bytes=gunzipSync(readFileSync(folder+'/'+name))
 const old=JSON.parse(bytes),from=old.at(-1).window,to=old[0].until
 if(name!==from+'_'+to+'.json.gz'||to>=versions.at(-1).to)throw Error('保存期間の不一致 '+name)
 const path='papers-'+to+'.json'
 writeFileSync(dir+path,bytes)
 versions.push({from,to,path})
}
writeFileSync(dir+'paper-periods.json',JSON.stringify(versions))
writeFileSync('src/public/digest.json',JSON.stringify([
 {title:'arXiv 論文マップ',path:'/papers',detail:papers[0].date+' までの '+papers.length.toLocaleString('ja-JP')+'件'},
 {title:'軟磁性材料の鉄損とB–H曲線',path:'/core',detail:'15材種の実測値と鉄損予測'},
 {title:'実測XANESの比較・解析',path:'/xanes',detail:'18元素・140件の実測値と手元のCSVを比較'},
 {title:'二元系状態図',path:'/phase',detail:'熱力学計算 ・ '+index.length.toLocaleString('ja-JP')+'件'},
 {title:'三元合金の非晶質形成',path:'/glass',detail:'実験データと組成ごとの推定'}
],null,2)+'\n')
console.log('Elastic',database.records.length,'Diagrams',index.length,'Papers',papers.length)
