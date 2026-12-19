import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {analyze} from '../.vitepress/theme/ml-math.mjs'
import {columns,labels} from '../.vitepress/theme/property-math.mjs'
import {catalog} from '../.vitepress/theme/property-meta.mjs'
console.log('property\tmethod\ttrain\ttest\tR\tR2\tMAE\tbaseline_MAE\tsteps\tconverged')
const read=s=>JSON.parse(gunzipSync(readFileSync('data/lab/prop-'+s+'.json.gz')))
const table=read('elements')
const keep=labels(table).flatMap((s,i)=>s.includes(' mean ')?[i]:[])
for(const [key,[name]] of Object.entries(catalog)){
 const rows=read(key).filter(r=>key!=='tc'||r[2]==='ck'),groups=rows.map(r=>r[6]),y=rows.map(r=>r[1])
 const cols=columns(groups,keep,table).filter(a=>a.some(v=>v!==a[0]))
 const X=y.map((_,i)=>cols.map(c=>c[i]))
 for(const method of ['pls','elastic','gam']){
  const res=analyze({method,X,y,groups,seed:42,alpha:.03,ratio:.5,components:3,knots:6})
  console.log([name,method,res.train,res.pred.length,...[res.R,res.r2,res.mae,res.naive].map(n=>n?.toPrecision(4)),res.steps,res.converged??'NA'].join('\t'))
 }
}
