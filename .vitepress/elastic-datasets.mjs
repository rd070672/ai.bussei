import {existsSync, readFileSync, writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {join} from 'node:path'
import {mpLabel} from './theme/mp-tables.mjs'
const origin='https://ai.bussei.jp'
const counts=new Map()
export function elasticDataset(path,en=false){
 if(path!=='elastic.md' && path!=='elastic-2015.md')return
 const legacy=path==='elastic-2015.md'
 const id=legacy?'elastic':'mpElastic'
 if(!counts.has(id)){
  const n=legacy?JSON.parse(readFileSync('data/elastic-2015.json')).rows.length:
    JSON.parse(gunzipSync(readFileSync('data/lab/mpElastic.json.gz'))).rows.length
  if(!Number.isInteger(n)||!n)throw Error('Missing elastic dataset: '+path)
  counts.set(id,n)
 }
 const count=counts.get(id), version=legacy?'de Jong 2015':mpLabel
 const label=legacy?'de Jong et al.':mpLabel
 const files=legacy?['elastic.csv','elastic.json']:['mpElastic.json']
 return {
  '@context':'https://schema.org','@type':'Dataset',
  name:(en?'Elastic properties of inorganic crystals':'無機結晶の弾性特性')+' · '+version,
  description:en?'Bulk and shear moduli for '+count.toLocaleString('en-US')+' crystals from '+label+'.':
   label+' の無機結晶'+count.toLocaleString('ja-JP')+'件の体積弾性率とせん断弾性率。',
  url:origin+(en?'/en/':'/')+path.slice(0,-3),version,inLanguage:en?'en':'ja',
  additionalProperty:{'@type':'PropertyValue',name:'Number of records',value:count},
  isBasedOn:legacy?['https://doi.org/10.5061/dryad.h505v','https://doi.org/10.6084/m9.figshare.7108787.v2']:['https://registry.opendata.aws/materials-project/'],
  citation:legacy?'https://doi.org/10.1038/sdata.2015.9':'https://doi.org/10.1063/1.4812323',
  license:legacy?origin+'/matminer-license.txt':'https://creativecommons.org/licenses/by/4.0/',
  variableMeasured:['Bulk modulus','Shear modulus','Poisson ratio',legacy?'Universal elastic anisotropy':"Young's modulus"],
  distribution:files.map(file=>({'@type':'DataDownload',encodingFormat:file.endsWith('.csv')?'text/csv':'application/json',contentUrl:origin+'/data/'+file}))
 }
}
// The English renderer replaces all Japanese structured data with a WebPage.
export function englishDatasetPages(dir){
 for(const id of ['elastic','elastic-2015']){
  const file=join(dir,'en',id+'.html')
  if(!existsSync(file))continue
  const page=readFileSync(file,'utf8')
  if(page.includes('"@type":"Dataset"'))continue
  const tag='<script type="application/ld+json">'+JSON.stringify(elasticDataset(id+'.md',true))+'</script>'
  writeFileSync(file,page.replace('</head>',tag+'</head>'))
 }
}
