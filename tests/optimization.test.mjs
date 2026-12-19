import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {simulate,front,hyper,ei,ehvi} from '../.vitepress/theme/optimization.mjs'
import {analyze} from '../.vitepress/theme/ml-math.mjs'
import {preset,prepare,describe} from '../.vitepress/theme/ml-data.mjs'
const read=k=>JSON.parse(gunzipSync(readFileSync(new URL('../data/lab/'+k+'.json.gz',import.meta.url))))
const pools=read('optimization')
test('Expected improvement and two-objective dominated area',()=>{
 const P=[[1,4],[2,3],[4,1],[1,2],[2,3]],ref=[0,0]
 assert.equal(hyper(P,ref),9)
 const f=front(P).map(i=>P[i])
 assert.equal(f.length,3)
 for(const mu of [[1,1],[3,3],[0,0],[6,5],[3,2],[2,5]])assert.equal(ehvi(mu,[0,0],f,ref),hyper([...P,mu],ref)-9)
 assert.ok(Math.abs(ei(0,1,0)-1/Math.sqrt(2*Math.PI))<1e-7)
 assert.equal(Object.keys(pools).length,14)
})
for(const [key,pool] of Object.entries(pools))test(key+' EI and EHVI',()=>{
 for(const size of [1,2]){
  const o={targets:pool.targets.slice(0,size),signs:[1,-1],initial:6,budget:25,seed:42}
  const {steps,optimum}=simulate(pool,o)
  assert.deepEqual(steps[0].chosen,steps[0].rand)
  assert.equal(new Set(steps.at(-1).chosen).size,25)
  assert.ok(steps.every((s,i)=>s.pending.every(p=>Number.isFinite(p.gain)&&p.gain>=0)&&s.base<=optimum+1e-7&&(!i||s.base>=steps[i-1].base-1e-8)))
 }
})
test('No leakage of unseen objectives into GP predictions or acquisition',()=>{
 const pool=structuredClone(pools.steel)
 const opt={targets:pool.targets,signs:[1,1],seed:9,budget:12,initial:6}
 const a=simulate(pool,opt).steps[0]
 pool.rows[a.next][pool.header.indexOf(pool.targets[0])]+=1e6
 assert.deepEqual(simulate(pool,opt).steps[0].pending,a.pending)
})
test('Experimental Ti, S, Fe scans on the shared relative energy grid',async()=>{
 const t=await preset('xafs',read),d=describe(t),ds=prepare(t,d.features,d.target,-2)
 assert.equal(ds.X.length,133)
 assert.equal(ds.X[0].length,99)
 for(const method of ['pca','tsne','umap','isomap']){
  const r=analyze({...ds,method,seed:42,neighbors:50,minDist:.15})
  assert.equal(r.xy.length,133);assert.ok(r.xy.flat().every(Number.isFinite))
 }
})
