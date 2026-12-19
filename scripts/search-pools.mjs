// Run after .vitepress/digest.mjs. Inputs are the same ML tables as /ml.
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
import {preset,describe,numberValue} from '../.vitepress/theme/ml-data.mjs'
const load=async k=>JSON.parse(fs.readFileSync('./src/public/data/'+k+'.json'))
const second={
 steel:'elongation_pct',composites:'mu_DC',core:'B_mT',magnets:'K_ac_MJ_m3',heusler:'formation_eV_atom',ribbons:'loss_J_m3',
 process:'temperature_C',elastic:'G_VRH_GPa',dielectric:'gap_eV',thermoelectric:'k_W_mK',glassmd:'mean_CN',transport:'field_T',phase:'x_mid',papers:'word_graphene'
}
const pools={}
for(const {key} of JSON.parse(fs.readFileSync('./.vitepress/theme/pilot-results.json')).comparison){
 const t=await preset(key,load),m=describe(t)
 const numeric=m.numeric.filter(c=>!c.skip&&c.h!=='material'&&c.h!=='measured_temperature_K'&&c.count>=10)
 const {header,rows}=t
 const features=m.features.map(i=>header[i]).filter(h=>h!=='measured_temperature_K')
 if(key==='transport')features.push('temperature_K')
 const targets=[header[m.target],second[key]]
 const cols=numeric.map(c=>c.h)
 if(!targets.every(x=>cols.includes(x)))throw Error(key+' '+targets)
 const eligible=rows.map((r,i)=>i).filter(i=>[...features,...targets].every(h=>Number.isFinite(numberValue(rows[i][header.indexOf(h)]))))
 let seed=42
 for(let i=0;i<Math.min(320,eligible.length);i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const j=i+Math.floor(seed/4294967296*(eligible.length-i))
  ;[eligible[i],eligible[j]]=[eligible[j],eligible[i]]
 }
 const selected=eligible.slice(0,320).sort((a,b)=>a-b)
 const data=selected.map(i=>numeric.map(c=>numberValue(rows[i][c.i])))
 console.log(key,eligible.length,selected.length,targets.map(h=>new Set(data.map(r=>r[cols.indexOf(h)])).size))
 pools[key]={header:cols,features,targets,rows:data,ids:selected.map(i=>i+1),total:eligible.length}
}
fs.writeFileSync('data/lab/optimization.json.gz',gzipSync(JSON.stringify(pools)))
