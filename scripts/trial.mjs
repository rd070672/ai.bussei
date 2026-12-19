// Offline evaluation only. Never runs during a normal site build.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {catalog,describe,prepare,preset} from '../.vitepress/theme/ml-data.mjs'
import {analyze,projectInput,random} from '../.vitepress/theme/ml-math.mjs'
import {Worker,isMainThread,workerData} from 'node:worker_threads'
import assert from 'node:assert/strict'

const [dir,mode='maps']=process.argv.slice(2)
if(!dir||!['maps','rf'].includes(mode))throw Error('node scripts/trial.mjs CACHE maps|rf')
const average=a=>a.reduce((s,v)=>s+v,0)/a.length
const options={seed:42,neighbors:15,minDist:.15}
const file=name=>join(dir,mode+'-'+name+'.json')

// Expected fraction of top-k neighbours in common, breaking boundary ties
// uniformly in each space. No labels or target information enter this score.
function neighbors(X){
 const n=X.length,k=Math.min(10,Math.floor((n-1)/3))
 const probs=X.map((row,i)=>{
  const d=new Float64Array(n)
  for(let j=0;j<n;j++){
   if(j===i){d[j]=Infinity;continue}
   let sum=0
   for(let v=0;v<row.length;v++)sum+=(row[v]-X[j][v])**2
   d[j]=sum
  }
  const threshold=d.slice().sort()[k-1]
  const tol=Math.max(1e-18,threshold*1e-10)
  let lower=0,equal=0
  for(const x of d)if(x<threshold-tol)lower++;else if(x<=threshold+tol)equal++
  return d.map(x=>x<threshold-tol?1:x<=threshold+tol?(k-lower)/equal:0)
 })
 return {probs,k}
}
function overlap(orig,xy){
 const {probs,k}=neighbors(xy)
 let total=0
 for(let i=0;i<xy.length;i++)for(let j=0;j<xy.length;j++)total+=probs[i][j]*orig.probs[i][j]
 return total/(k*xy.length)
}
function projection(ds){
 const full={},metrics=[]
 const ids=ds.X.map((_,i)=>i),rng=random(42)
 if(ids.length>1000){
  for(let i=0;i<1000;i++){
   const k=i+Math.floor(rng()*(ids.length-i))
   ;[ids[i],ids[k]]=[ids[k],ids[i]]
  }
  ids.length=1000;ids.sort((a,b)=>a-b)
 }
 const same=ids.map(i=>ds.X[i]),input=projectInput(same),orig=neighbors(input.z)
 for(const method of ['pca','umap','tsne']){
  const runs=method==='pca'?[15]:[15,ids.length<95?3:30]
  for(const nn of runs){
   const primary=nn===15
   const r=analyze({...options,method,neighbors:nn,X:primary?ds.X:same})
   assert(r.xy.every(p=>p.length===2&&p.every(Number.isFinite)))
   if(primary)full[method]=r.xy.length
   if(primary&&method==='tsne')assert.deepEqual(r.ids,ids)
   const comp=r.xy.length===same.length?r:analyze({...options,method,X:same})
   metrics.push({method,param:comp.k??null,score:overlap(orig,comp.xy),variance:r.variance?.slice(0,2).reduce((s,v)=>s+v,0)})
  }
 }
 return {full,common:ids.length,k:orig.k,metrics,omitted:input.omitted}
}
async function run(name){
 const hash=createHash('sha256')
 const t=await preset(name,k=>{
  const raw=readFileSync('src/public/data/'+k+'.json')
  hash.update(raw)
  return JSON.parse(raw)
 })
 const {target,features,group}=describe(t)
 const ds=prepare(t,features,target,mode==='rf'?group:-2)
 const info={name,hash:hash.digest('hex'),rows:t.rows.length,n:ds.X.length,target:t.header[target],features:features.map(i=>t.header[i]),group:t.header[group]||'same X'}
 let output
 if(mode==='maps')output=projection(ds)
 else {
  const {evaluate}=await import('./trial-regression.mjs')
  output=evaluate(name,t,ds,info)
 }
 writeFileSync(file(name),JSON.stringify({...info,...output})+'\n')
 console.log(mode,name,ds.X.length,output.common??output.scores?.length??'-')
}
if(isMainThread){
 mkdirSync(dir,{recursive:true})
 const queue=Object.keys(catalog).filter(name=>name!=='xafs'&&!existsSync(file(name)))
 async function lane(){
  while(queue.length){
   const name=queue.shift()
   await new Promise((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:name,argv:[dir,mode]})
    worker.on('error',reject)
    worker.on('exit',code=>code===0?resolve():reject(Error(name+' exit '+code)))
   }).catch(e=>{console.error('failed',name,e);process.exitCode=1})
  }
 }
 await Promise.all([lane(),lane(),lane()])
}else await run(workerData)
