import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {catalog,preset,describe,prepare} from '../../.vitepress/theme/ml-data.mjs'
import {random} from '../../.vitepress/theme/ml-math.mjs'
import {partition} from '../../.vitepress/theme/ml-forest.mjs'
const out='.vitepress/.temp/pilot/'
mkdirSync(out,{recursive:true})
for(const [key,label] of Object.entries(catalog)){
 // Only datasets used by compare.py, maps.py and bayes.py have a pilot split.
 if(!'steel composites core magnets heusler ribbons process elastic dielectric thermoelectric glassmd transport phase papers glass xanes mn'.split(' ').includes(key))continue
 const hash=createHash('sha256')
 const t=await preset(key,k=>{
  const raw=readFileSync('src/public/data/'+k+'.json')
  hash.update(raw)
  return JSON.parse(raw)
 })
 const {target,features,group}=describe(t)
 const ds=prepare(t,features,target,group)
 const rng=random(42),idx=ds.X.map((_,i)=>i)
 if(idx.length>5000&&key!=='glass'){
  for(let i=0;i<5000;i++){
   const j=i+Math.floor(rng()*(idx.length-i))
   ;[idx[i],idx[j]]=[idx[j],idx[i]]
  }
  idx.length=5000
  idx.sort((a,b)=>a-b)
 }
 const get=a=>idx.map(i=>a[i])
 const groups=get(ds.groups)
 const d={key,label,hash:hash.digest('hex'),target:t.header[target],features:features.map(i=>t.header[i]),X:get(ds.X),y:get(ds.y),groups,group:t.header[group]||'同じ説明変数'}
 d.sourceRows=get(ds.ids).map(i=>i+1)
 if(key==='glass'){
  const rows=JSON.parse(readFileSync('src/public/data/glass.json')).filter(r=>r[4]==='ok')
  d.meta=ds.ids.map((i,j)=>{
   if(rows[i][5]!==groups[j]||rows[i][0]!==t.rows[i][0])throw Error('glass alignment')
   return [rows[i][3],rows[i][6]]
  })
 }else if(['xanes','mn'].includes(key))d.meta=ds.ids.map(i=>t.rows[i].slice(0,2))
 else Object.assign(d,partition(groups,rng))
 writeFileSync(out+key+'.json',JSON.stringify(d))
 console.log(key,idx.length)
}
