import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { analyze } from '../scripts/analysis.mjs'
import { csv } from './theme/materials.mjs'
const source = JSON.parse(readFileSync('data/elastic-2015.json','utf8'))
const database = analyze(source)
const dir = 'src/public/data/'
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'elastic.json',JSON.stringify(database)+'\n')
writeFileSync(dir+'elastic.csv',csv(database.records))
writeFileSync('src/public/digest.json',JSON.stringify([
  {title:'無機結晶の弾性特性',path:'/#database',detail:'第一原理計算・'+database.records.length.toLocaleString('ja-JP')+'件'}
],null,2)+'\n')
console.log('Elastic records:',database.records.length)
