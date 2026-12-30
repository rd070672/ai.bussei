import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {normalize,mix,mean} from '../.vitepress/theme/measure.mjs'
import {analysisTable,bestPair,edgeName,explained,peakEnergy,rankScans,doi} from '../.vitepress/theme/xanes.mjs'
import {sourceText} from '../.vitepress/theme/source-archive.mjs'
import {encode} from '../.vitepress/theme/research.mjs'

const read=name=>JSON.parse(gunzipSync(readFileSync('data/lab/'+name+'.json.gz')))
const extra=read('xanes-extra')
const groups=Object.groupBy([...read('xanes'),...extra],edgeName)
const manifest=JSON.parse(readFileSync('data/xanes-sources.json'))
const near=(x,y,tol=1e-5)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y)

test('Each measured edge has a common grid and traceable, normalized references',()=>{
 assert.equal(Object.keys(groups).length,18)
 assert.equal(Object.values(groups).flat().length,140)
 assert.equal(extra.filter(r=>r[10]==='xanesMdr').length,77)
 assert.equal(extra.filter(r=>r[10]==='xanesLisa').length,11)
 assert.equal(extra.filter(r=>r[10]==='xanesCd').length,17)
 assert.equal(Object.keys(groups).filter(k=>k.endsWith(' L₃')).length,4)
 assert.equal(manifest.length,extra.length)
 for(const [el,name,file,id,key,sha] of manifest){
  const matches=extra.filter(r=>r[0]===el&&r[1]===name&&r[2]===file&&r[8]===id&&r[10]===key)
  assert.equal(matches.length,1)
  assert.match(sha,/^[0-9a-f]{64}$/)
  assert.match(id,/^10\.(48505\/nims|5281\/zenodo)\.\d+$/)
 }
 for(const rows of Object.values(groups)){
  assert.ok(new Set(rows.map(r=>r[1])).size>=3)
  assert.equal(new Set(rows.map(r=>r[10])).size,1)
  assert.equal(new Set(rows.map(r=>r[2])).size,rows.length)
  const grid=rows[0][4].map((_,i)=>rows[0][3]+i*.5)
  for(const [,,,start,y,raw] of rows){
   assert.equal(start,grid[0])
   assert.equal(y.length,grid.length)
   const z=normalize(grid.map((x,i)=>[x,raw[i]]),grid)
   z.forEach((v,i)=>near(y[i],v,.001))
   near(mean(y.slice(0,10)),0)
   near(mean(y.slice(-10)),1)
   assert.ok(peakEnergy(y,start)>start&&peakEnergy(y,start)<grid.at(-1))
  }
  const [a,b]=explained(rows)
  assert.ok(a>=b&&b>0&&a+b<=1.00001)
  for(const j of [6,7])near(mean(rows.map(r=>r[j])),0)
 }
})
test('Fit search excludes target replicates and resolves known 30/70 mixtures',()=>{
 for(const rows of Object.values(groups)){
  const [a,b]=[rows[0],rows.find(r=>r[1]!==rows[0][1])]
  const target=a[4].map((v,i)=>.3*v+.7*b[4][i])
  const pair=bestPair(rows,target)
  assert.deepEqual([pair.a,pair.b],[a[1],b[1]])
  near(pair.error,0)
  near(mix(target,a[4],b[4]).f,.3)
  for(const r of rows){
   const fit=bestPair(rows,r[4],r[1])
   assert.ok(fit&&![fit.a,fit.b].includes(r[1]))
   const first=rankScans(rows,r[4])[0]
   near(first.error,0)
   near(first.delta,0)
  }
 }
})
test('XANES CSV and ZIP attribute only the relevant sources and separate local scans',()=>{
 for(const rows of Object.values(groups)){
  const a=rows[0],b=rows.find(r=>r[1]!==a[1])
  for(const pca of [false,true]){
   const [key,header,data,note,refs]=analysisTable(rows,0,a[4],a,b,pca)
   const csv=encode(header,data,key,note)
   const credit=sourceText(key,'data.csv',data.length,note,refs)
   for(const r of pca?rows:[a,b]){
    assert.ok(csv.includes(doi(r))&&credit.includes(doi(r)))
   }
   if(key!=='xanes')assert.ok(!credit.includes('zenodo.22554443'))
   if(!pca){
    assert.equal(data[0][header.indexOf('target_doi')],'')
    near(data[0][header.indexOf('target_minus_fit')],0)
    near(data[0][header.indexOf('weight_A')],1)
   }else assert.equal(data.length,rows.length)
  }
 }
})
test('No extrapolation or edge detection on a one-sided endpoint',()=>{
 assert.throws(()=>normalize([[1,0],[2,1],[3,1]],[0,1,2,3]))
 assert.equal(peakEnergy([0,3,2,1,1],100),100.5)
})
