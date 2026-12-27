import models from './weights.json' with {type:'json'}
import elastic from './elastic-weights.json' with {type:'json'}
import {descriptor,loadNetwork} from './encoder.mjs'
import {predictElastic} from './elastic.mjs'

export const methods=['nn','ridge','quadratic']
export const training=[...models.structure.rows,models.stability.train,models.stability.train,...Array(3).fill(elastic.train)]
export const validation=[...models.structure.test,...models.stability.test,...Array(3).fill(elastic.test)]
export const mae=method=>[...models.structure[method].mae,...models.stability[method].mae,...elastic[method].mae]
export const examples={
 NaCl:'NaCl\n1\n0 2.82 2.82\n2.82 0 2.82\n2.82 2.82 0\nNa Cl\n1 1\nDirect\n0 0 0\n0.5 0.5 0.5',
 Fe:'Fe bcc\n2.866\n1 0 0\n0 1 0\n0 0 1\nFe\n2\nDirect\n0 0 0\n0.5 0.5 0.5',
 Si:'Si\n2.715\n0 1 1\n1 0 1\n1 1 0\nSi\n2\nDirect\n0 0 0\n.25 .25 .25'
}
function check(ok){if(!ok)throw Error('POSCAR')}
export function parse(text){
  check(text.length<=16000)
  const lines=text.trim().split(/\r?\n/).map(s=>s.trim().split(/\s+/))
  const scale=Number(lines[1]?.[0])
  check(lines.length>=9&&lines[1].length===1&&scale>0&&Number.isFinite(scale))
  function triple(row){
    check(row?.length>=3)
    const xyz=row.slice(0,3).map(Number)
    check(xyz.every(Number.isFinite))
    return xyz
  }
  const base=lines.slice(2,5).map(r=>triple(r).map(v=>v*scale))
  const [[a,b,c],[d,e,f],[g,h,i]]=base
  const vol=Math.abs(a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g))
  const elements=lines[5],counts=lines[6].map(Number)
  check(counts.length===elements.length&&counts.length<=20&&counts.every(x=>Number.isInteger(x)&&x>=1&&x<=20))
  const atom=elements.flatMap((s,j)=>Array(counts[j]).fill(models.symbols.indexOf(s)+1))
  const n=atom.length,v=vol/n
  check(atom.every(z=>z>0)&&n<=20&&v>=1&&v<=250&&/^d/i.test(lines[7][0]))
  const coords=atom.flatMap((_,j)=>triple(lines[8+j]).map(t=>t-Math.floor(t)))
  // Check close contacts in the neighboring periodic images.
  for(let j=0;j<n;j++)for(let k=0;k<=j;k++){
    const diff=[0,1,2].map(l=>coords[3*j+l]-coords[3*k+l]).map(x=>x-Math.round(x))
    for(let l=-1;l<=1;l++)for(let m=-1;m<=1;m++)for(let r=-1;r<=1;r++){
      if(j===k&&!l&&!m&&!r)continue
      const u=diff[0]+l,w=diff[1]+m,t=diff[2]+r
      check((u*a+w*d+t*g)**2+(u*b+w*e+t*h)**2+(u*c+w*f+t*i)**2>=1)
    }
  }
  const density=atom.reduce((s,z)=>s+models.masses[z-1],0)*1.6605390666/vol
  return {atom,v,density,formula:elements.map((s,j)=>s+(counts[j]===1?'':counts[j])).join(''),features:descriptor(atom,base,coords)}
}

export async function networks(read){
  const [structure,stability]=await Promise.all(['structure','stability'].map(async key=>
    loadNetwork(await read(key),models[key].nn.sha,109,key==='structure'?4:2)))
  return {structure,stability}
}
function regression(meta,method,input){
  const g=meta.mean.map((m,i)=>(input[i+99]-m)/meta.std[i])
  const x=[1,...input.slice(0,99),...g]
  if(method==='quadratic'){
    for(const t of input.slice(0,99))for(const r of g)x.push(t*r)
    for(let i=0;i<10;i++)for(let j=i;j<10;j++)x.push(g[i]*g[j])
  }
  return meta[method].weights.map(w=>w.reduce((sum,t,i)=>sum+t*x[i],0))
}
export function predict(cell,method,nets){
  const {atom,features,v}=cell
  function run(key){
    if(atom.some(z=>!models[key].elements[z-1]))return null
    return method==='nn'?nets[key](features):regression(models[key],method,features)
  }
  const values=run('structure'),energy=run('stability')
  const above=energy?Math.max(0,energy[1]):null
  const formation=energy?(new Set(atom).size===1?above/1000:Math.min(energy[0],above/1000)):null
  return [...(values?values.slice(0,3).map(v=>Math.max(0,v)):[null,null,null]),formation,above,...(predictElastic(atom,v,method)??[null,null,null])]
}
