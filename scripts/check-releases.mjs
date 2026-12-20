// Read-only. Resolve the dataset series, not just the DOI of the pinned file.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
const texts=['src/about.md','src/layered.md','.vitepress/theme/research.mjs','.vitepress/theme/property-meta.mjs'].map(read).join('\n')
const pinned=new Set(texts.match(/10\.6084\/m9\.figshare\.\d+\.v\d+|10\.5281\/zenodo\.\d+/g))
const checks=[]
const add=(name,local,check)=>checks.push({name,local,check})
async function request(url){
 const res=await fetch(url,{signal:AbortSignal.timeout(45000)})
 if(!res.ok)throw Error('HTTP '+res.status+' '+url)
 return res
}
const json=async url=>(await request(url)).json()
const datacite=async doi=>(await json('https://api.datacite.org/dois/'+doi)).data.attributes
for(const doi of pinned){
 if(doi.includes('figshare')){
  const id=doi.match(/figshare\.(\d+)/)[1]
  add('Figshare',doi,async()=>(await json('https://api.figshare.com/v2/articles/'+id)).doi)
 }else{
  add('Zenodo',doi,async()=>{
   const {relatedIdentifiers}=await datacite(doi)
   const parent=relatedIdentifiers.find(x=>x.relationType==='IsVersionOf')?.relatedIdentifier
   if(!parent)throw Error('No series DOI')
   const ids=(await datacite(parent)).relatedIdentifiers.filter(x=>x.relationType==='HasVersion').map(x=>x.relatedIdentifier)
   if(!ids.includes(doi))throw Error('Pinned DOI missing in version list')
   // Identification of other releases requires review; DOI order is not version order.
   if(ids.length===1)return doi
   const dated=await Promise.all(ids.map(async id=>[id,(await datacite(id)).created]))
   return dated.sort((a,b)=>b[1].localeCompare(a[1]))[0][0]
  })
 }
}
add('MP',read('.vitepress/theme/mp-tables.mjs').match(/Materials Project (\d{4}\.\d{2}\.\d{2})/)[1],async()=>(await json('https://api.materialsproject.org/heartbeat')).db_version)
add('MC2D','17gf6-84915',async()=>(await json('https://archive.materialscloud.org/api/records/17gf6-84915/versions/latest')).id)
add('MagNet',read('scripts/fetch_atlas.py').match(/MagNet\/resolve\/([a-f0-9]+)/)[1],async()=>(await json('https://huggingface.co/api/datasets/minjiechen/MagNet')).sha)
for(const [,name,url,hash] of read('scripts/supercon.py').matchAll(/"(uci.zip|nims.csv)": \("(https:[^"]+)",\s*"([a-f0-9]{64})"/g)){
 add(name,hash,async()=>createHash('sha256').update(Buffer.from(await (await request(url)).arrayBuffer())).digest('hex'))
}
async function audit({name,local,check}){
 try{
  const current=await check()
  if(!current)throw Error('No release metadata')
  return {name,local,current,status:current===local?'match':'review'}
 }catch(e){return {name,local,status:'unknown',error:e.message}}
}
const report=[]
for(let i=0;i<checks.length;i+=3)report.push(...await Promise.all(checks.slice(i,i+3).map(audit)))
console.log(JSON.stringify({checked:new Date().toISOString(),report},null,2))
if(report.some(x=>x.status!=='match'))process.exitCode=1
