import {labels,columns,corr,ranks} from './property-math.mjs'

// The weighted moments below are computed once per distinct element, including repeated symbols.
export const extraNames=['mass_variance','volume_variance','Tm_sd_K','moment_sd','fraction_3d','fraction_4f_series',
 'd_holes_3d','d_filling_3d','unlike_pair','FeCo_pair','magnetic_p_pair','radius_chi_cov','moment_density','valence_sd']
export const extraScale=[0.3,0.3,750,1,.5,.3,4,.5,.5,.25,.5,.2,.1,4]
export function extraValues(fractions,table){
 const a=fractions.map(([e,c])=>[table.elements[e],c,e])
 const sum=fn=>a.reduce((s,[p,c,e])=>s+c*fn(p,e,c),0)
 const mean=k=>sum(p=>p[k])
 const sd=k=>{const m=mean(k);return Math.sqrt(sum(p=>(p[k]-m)**2))}
 const rel=k=>(sd(k)/mean(k))**2
 const r=mean(6),chi=mean(7)
 const d=p=>p[0]>=21&&p[0]<=30
 const mag=e=>['Fe','Co','Ni'].includes(e)
 const c=e=>sum((p,s)=>+(s===e))
 return [rel(2),rel(18),sd(3),sd(20),sum(p=>+d(p)),sum(p=>+(p[0]>=57&&p[0]<=71)),
  sum(p=>d(p)?10-p[10]:0),sum(p=>d(p)?p[10]/10:0),
  Math.max(0,1-sum((p,e,f)=>f)),2*c('Fe')*c('Co'),2*sum((p,e)=>+mag(e))*sum(p=>+(p[4]>=13&&p[4]<=18)),
  sum(p=>(p[6]/r-1)*(p[7]-chi)),mean(20)/mean(18),sd(12)]
}
export const magIndices=table=>table.names.flatMap((_,i)=>Array.from({length:6},(_,j)=>6*i+j))
export function combinedFeatures(groups,table){
 const indices=magIndices(table)
 const col=columns(groups.map(g=>g.formula),indices,table)
 const names=labels(table)
 return {header:[...indices.map(i=>names[i]),...extraNames],rows:groups.map((g,i)=>[...col.map(c=>c[i]),...extraValues(g.fractions,table)])}
}
export function associations(x,y){
 const a=[],b=[],indices=[]
 for(let i=0;i<x.length;i++)if(Number.isFinite(x[i])&&Number.isFinite(y[i])){a.push(x[i]);b.push(y[i]);indices.push(i)}
 if(a.length<4)return null
 const stable=v=>Math.max(...v)-Math.min(...v)>1e-10*Math.max(1,...v.map(Math.abs))
 if(!stable(a)||!stable(b))return null
 const rounded=v=>v.map(k=>Number(k.toPrecision(12)))
 return {n:a.length,r:corr(a,b),rho:corr(ranks(rounded(a)),ranks(rounded(b))),indices}
}
