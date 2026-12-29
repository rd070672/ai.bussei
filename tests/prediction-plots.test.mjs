import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {diagnostics,coverage,subsets} from '../.vitepress/theme/prediction-diagnostics.mjs'
import {analyze,random} from '../.vitepress/theme/ml-math.mjs'
import {matchLocalDos,dosModel,joinDos} from '../.vitepress/theme/magnetic-dos.mjs'
import {gunzipSync} from 'node:zlib'
test('user labels require unique DOS matches and preserve zero without changing public data',()=>{
 const read=name=>JSON.parse(gunzipSync(readFileSync(new URL('../data/lab/'+name+'.json.gz',import.meta.url))))
 const table=read('prop-elements')
 const data=joinDos(read('magnetostriction-dos'),[],table)
 const sample=dosModel(data.map(r=>({...r,lambda:1}))).filter(r=>r.key).slice(0,8)
 const head='formula,lambda100_ppm\n',csv=head+sample.map((r,i)=>r.formula+','+i).join('\n')
 const matches=matchLocalDos(csv,data,table)
 assert.equal(dosModel(matches.rows).length,8)
 assert.equal(dosModel(matches.rows)[0].y,0)
 assert.equal(dosModel(data).length,0)
 assert.throws(()=>matchLocalDos(csv+'\n'+sample[1].formula+',0',data,table))
 assert.throws(()=>matchLocalDos(head+'Fe,',data,table))
 assert.equal(dosModel(matchLocalDos(csv,[...data,data.find(r=>r.key===sample[0].key)],table).rows).length,7)
})
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(a)),a+' vs '+b)
test('14 datasets: all holdout pairs reproduce the selected model and RF metrics',()=>{
 const data=JSON.parse(readFileSync(new URL('../.vitepress/theme/pilot-results.json',import.meta.url)))
 for(const d of data.comparison){
  assert.equal(d.points.length,d.test)
  assert.equal(new Set(d.points.map(r=>r[0])).size,d.test)
  for(const [k,m] of [[2,d.hold],[3,d.rf]]){
   const stats=diagnostics(d.points.map(p=>[p[1],p[k]]))
   close(stats.r2,m.r2);close(stats.mae,m.mae)
  }
 }
})
test('signed errors, ties, null variance, zero range and invalid rows',()=>{
 const s=diagnostics([[3,5],[1,0]])
 assert.equal(s.worst,0);assert.equal(s.bias,.5);assert.equal(s.mae,1.5)
 assert.equal(diagnostics([[0,0]]).r2,null)
 assert.ok(diagnostics([[0,0]]).errorLimit>0)
 assert.throws(()=>diagnostics([[null,1]]))
 assert.equal(diagnostics([]),null)
})
test('training-only bounds and whole nested groups',()=>{
 const X=Array.from({length:60},(_,i)=>[i,i%2])
 const train=X.slice(0,56).map((_,i)=>i),groups=X.map((_,i)=>i>>1)
 const c=coverage(X,train,[58,59])
 assert.deepEqual(c.bounds,[[0,55],[0,1]]);assert.deepEqual(c.outside,[[0],[0]])
 const sets=subsets(train,groups,random(37))
 assert.equal(sets.length,4)
 for(const [j,ids] of sets.entries()){
  assert.ok(ids.every(i=>ids.includes(i^1)&&train.includes(i)))
  if(j)assert.ok(sets[j-1].every(i=>ids.includes(i)))
 }
})
for(const method of ['rf','elastic','pls','gam'])test(method+' learning curves never change the fitted model, holdout or explanations',()=>{
 const X=Array.from({length:100},(_,i)=>[Math.sin(i),i%7,i*i])
 const opts={X,y:X.map(([x,y,z])=>x+4*y+z/4000),groups:X.map((_,i)=>i>>1),seed:42,method}
 const a=analyze(opts),b=analyze({...opts,curve:true})
 for(const k of ['ids','pred','xy','shap','contributions','coverage'])assert.deepEqual(a[k],b[k])
 assert.equal(b.curve.at(-1).n,b.train)
 assert.ok(b.curve.length>=2)
 close(b.curve.at(-1).test,b.mae)
 const y=opts.y.slice()
 for(const i of a.ids)y[i]+=10
 const other=analyze({...opts,y,curve:true})
 assert.deepEqual(other.pred,b.pred)
 assert.deepEqual(other.curve.map(p=>p.train),b.curve.map(p=>p.train))
})
