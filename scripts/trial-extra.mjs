import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {describe,prepare,preset} from '../.vitepress/theme/ml-data.mjs'
import {alternative,variants} from '../.vitepress/theme/ml-variants.mjs'
import {fit,seeds} from './trial-regression.mjs'
for(const name of ['process','dielectric','transport','glassmd','phase','core']){
 const t=await preset(name,k=>JSON.parse(readFileSync('src/public/data/'+k+'.json')))
 const {features,target,group}=describe(t)
 const base=prepare(t,features,target,group)
 const ds=alternative(name,t,base,features.map(i=>t.header[i]))
 const scores=seeds.map(seed=>fit(ds,ds.features,seed))
 writeFileSync(join(process.argv[2],'extra-'+name+'.json'),JSON.stringify({name,label:variants[name],features:ds.features,group:ds.group,scores})+'\n')
 console.log(name,scores.map(r=>r.r2?.toFixed(2)))
}
