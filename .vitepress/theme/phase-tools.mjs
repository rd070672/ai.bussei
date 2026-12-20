import {parseCsv} from './local-csv.mjs'
import {numberValue} from './ml-data.mjs'

// The horizontal coordinate always refers to the second selected element.
export const gridSystems=['Al-Zn','Al-Mg','Al-Fe','Au-Sn','Cu-Mg','Pb-Sn']
export function orient(d,b){
 if(d.elements[1]===b)return d
 if(d.elements[0]!==b)throw Error('component')
 return {...d,elements:[...d.elements].reverse(),
  regions:d.regions.map(pair=>pair.map(p=>({...p,x:p.x.map(x=>1-x)}))),
  invariants:d.invariants.map(v=>({...v,points:v.points.map(p=>({...p,x:1-p.x}))}))}
}
export function experiment(text,b){
 const [headers,...rows]=parseCsv(text)
 const i=headers.indexOf('x_'+b),j=headers.indexOf('T_K')
 if(i<0||j<0||rows.length>5000)throw Error('columns')
 return rows.map(row=>{
  const x=numberValue(row[i]),t=numberValue(row[j])
  if(!(x>=0&&x<=1&&Number.isFinite(t)&&t>0))throw Error('range')
  return {x,t}
 })
}
export function convexHull(records){
 const points=[...records].sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 if(points[0]?.[0]!==0||points.at(-1)[0]!==1)throw Error('純元素の参照値が必要です。')
 const vertices=[]
 for(const p of points){
  if(vertices.at(-1)?.[0]===p[0])continue
  while(vertices.length>=2){
   const [a,b]=vertices.slice(-2)
   if((b[1]-a[1])*(p[0]-b[0])<(p[1]-b[1])*(b[0]-a[0]))break
   vertices.pop()
  }
  vertices.push(p)
 }
 let j=1
 const rows=points.map(([x,e,formula,id,sg])=>{
  while(vertices[j][0]<x)j++
  const a=vertices[j-1],b=vertices[j],weight=(x-a[0])/(b[0]-a[0])
  const above=Math.max(0,e-(a[1]*(1-weight)+b[1]*weight))
  const products=weight===0?[a]:weight===1?[b]:[a,b]
  return {x,e,formula,id,sg,above:above<1e-10?0:above,products}
 })
 return {vertices,rows}
}
