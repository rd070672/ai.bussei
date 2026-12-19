// Extra predictors depend only on recorded input fields. Preserve missingness.
export const variants={
 process:'試験温度の区分を追加',
 dielectric:'結晶系と元素の有無を追加',
 phase:'合金系の元素を追加',
 core:'未知の材種を評価',
 transport:'未学習の温度で評価',
 glassmd:'配位数を除き、同じ冷却・焼鈍条件をまとめる'
}
// Derive the same comparison columns used by the offline trials. Preserve the
// original row order and keep all columns in the downloaded table.
export function withComparison(t,defaults){
 if(!Object.hasOwn(variants,t.key)||t.filtered)return t
 const ids=t.rows.map((_,i)=>i)
 const features=defaults.features.map(i=>t.header[i])
 const ds=alternative(t.key,t,{ids,X:ids.map(()=>[])},features)
 const extra=ds.features.filter(h=>!t.header.includes(h))
 const needsGroup=ds.group&&!t.header.includes(ds.group)
 const header=[...t.header,...extra,...(needsGroup?[ds.group]:[])]
 const rows=extra.length||needsGroup?t.rows.map((r,i)=>[...r,...ds.X[i],...(needsGroup?[ds.groups[i]]:[])]):t.rows
 return {...t,header,rows,comparison:{features:ds.features.map(h=>header.indexOf(h)),group:ds.group?header.indexOf(ds.group):defaults.group}}
}
export function alternative(name,t,ds,features){
 const col=k=>t.header.indexOf(k)
 const values=k=>ds.ids.map(i=>t.rows[i][col(k)])
 if(name==='core'||name==='transport'){
  const key=name==='core'?'material':'temperature_K'
  return {...ds,features,groups:values(key),group:key}
 }
 if(name==='glassmd'){
  const cooling=values('cooling'),temperature=values('temperature_K')
  return {...ds,features:features.slice(0,3),X:ds.X.map(r=>r.slice(0,3)),groups:cooling.map((c,i)=>c+'_'+temperature[i]),group:'cooling + temperature_K'}
 }
 const extra=[],matrix=ds.X.map(r=>r.slice())
 function add(key,a){extra.push(key);a.forEach((v,i)=>matrix[i].push(+v))}
 if(name==='process'){
  const temps=values('temperature_C').map(v=>String(v).trim())
  const category=temps.map(s=>{
   if(/^(RT|ambient|room temperature)$/i.test(s))return 'room'
   if(!/^-?\d+(\.\d+)?$/.test(s))return 'unspecified'
   return +s<0?'cold':+s<=40?'room':+s<=400?'warm':+s<=800?'hot':'above800'
  })
  for(const k of ['cold','room','warm','hot','above800','unspecified'])add('T_'+k,category.map(v=>v===k))
 }else if(name==='phase'||name==='dielectric'){
  if(name==='dielectric'){
   const families=values('space_group').map(n=>[2,15,74,142,167,194,230].findIndex(m=>n<=m))
   for(let i=0;i<7;i++)add('crystal_'+(i+1),families.map(v=>v===i))
  }
  const systems=values(name==='phase'?'system':'formula').map(k=>k.match(/[A-Z][a-z]?/g)||[])
  const symbols=name==='phase'?'Fe Al Cu Ni Co Cr Si Ti C Mg Mn Zn':'O F N Cl S Br I Te Se P As Ti Ba Pb'
  for(const e of symbols.split(' '))add('has_'+e,systems.map(a=>a.includes(e)))
 }else throw Error(name)
 return {...ds,X:matrix,features:[...features,...extra]}
}
