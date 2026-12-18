import {computed,watch,shallowRef,ref} from 'vue'
export const unique=a=>[...new Set(a)]
export const num=x=>x==null?'—':Number(x.toPrecision(5)).toLocaleString('ja-JP',{maximumSignificantDigits:5})
export function range(a) {
 let l=Infinity,h=-Infinity
 for(const x of a){if(!Number.isFinite(x))continue;l=Math.min(l,x);h=Math.max(h,x)}
 if(l>h)return [0,1]
 const pad=(h-l||Math.abs(h)*.1||1)*.05
 return [l>=0?Math.max(0,l-pad):l-pad,h+pad]
}
export const line=(title,points,color='A')=>({title,points,color})
export function usePart(key){
 const data=shallowRef([]),error=ref(false),loading=ref(true)
 watch(key,async(name,_,cleanup)=>{
  const ctrl=new AbortController()
  cleanup(()=>ctrl.abort())
  error.value=false;data.value=[];loading.value=true
  try{
   const res=await fetch('/data/'+name+'.json',{signal:ctrl.signal})
   if(!res.ok)throw Error()
   const list=await res.json()
   if(!ctrl.signal.aborted)data.value=list
  }catch{if(!ctrl.signal.aborted)error.value=true}
  finally{if(!ctrl.signal.aborted)loading.value=false}
 },{immediate:true})
 return {data,error,loading}
}
export function selection(rows){
 const chosen=shallowRef()
 watch(rows,()=>chosen.value=undefined)
 const current=computed(()=>chosen.value||rows.value[0])
 return {chosen,current}
}
export function sample(rows,n=1500){
 if(rows.length<=n)return rows
 return Array.from({length:n},(_,i)=>rows[Math.floor(i*(rows.length-1)/(n-1))])
}
