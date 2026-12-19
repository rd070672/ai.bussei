<script setup>
import {computed,ref,watch,watchEffect} from 'vue'
import Axes from './Axes.vue'
import {range} from './atlas.mjs'
import {ticks} from './properties.mjs'
import {colors} from './property-meta.mjs'
const p=defineProps({x:[Array,Object],y:[Array,Object],groups:Array,xlabel:String,ylabel:String,log:Boolean,diagonal:Boolean,front:Set})
const canvas=ref(null),index=ref(0)
const legend=computed(()=>{
 const counts=new Map()
 for(const n of p.groups)counts.set(n,(counts.get(n)||0)+1)
 return [...counts].sort((a,b)=>a[0].localeCompare(b[0]))
})
const bounds=computed(()=>range([...p.x,...p.y]))
const xr=computed(()=>p.diagonal?bounds.value:range(p.x)),yr=computed(()=>p.diagonal?bounds.value:range(p.y))
const scale=(v,[a,b])=>(v-a)/(b-a||1)
const px=i=>80+574*scale(p.x[i],xr.value),py=i=>390-345*scale(p.y[i],yr.value)
watch(()=>p.x,()=>index.value=0,{flush:'sync'})
watchEffect(()=>{
 const el=canvas.value
 if(!el)return
 const ctx=el.getContext('2d')
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,700,465)
 if(p.diagonal){
  ctx.save();ctx.setLineDash([5,5]);ctx.strokeStyle='#8e929c'
  ctx.beginPath();ctx.moveTo(80,390);ctx.lineTo(654,45);ctx.stroke();ctx.restore()
 }
 const map=new Map(legend.value.map(([n],j)=>[n,colors[j%colors.length]])),n=p.x.length
 for(let i=0;i<n;i++){
  ctx.fillStyle=map.get(p.groups[i])
  ctx.globalAlpha=p.front?.has(i)?1:p.front?.size ? .28 : n>5000 ? .42 : .76
  const x=px(i),y=py(i)
  if(n>5000)ctx.fillRect(x-1.4,y-1.4,2.8,2.8)
  else{ctx.beginPath();ctx.arc(x,y,n>800?2.6:4.3,0,Math.PI*2);ctx.fill()}
 }
 ctx.globalAlpha=1
 if(p.front)for(const i of p.front){
  ctx.beginPath();ctx.arc(px(i),py(i),6,0,Math.PI*2);ctx.strokeStyle='#e56612';ctx.lineWidth=2;ctx.stroke()
 }
},{flush:'post'})
function pick(e){
 const box=canvas.value.getBoundingClientRect()
 const x=700*(e.clientX-box.left)/box.width,y=465*(e.clientY-box.top)/box.height
 let best=800
 for(let i=0;i<p.x.length;i++){
  const d=(px(i)-x)**2+(py(i)-y)**2
  if(d<best){best=d;index.value=i}
 }
}
</script>
<template>
 <div class="scatter" v-if="x.length">
  <div class="legend"><span v-for="([n,count],j) in legend" :key="n"><i :style="{background:colors[j%colors.length]}"/>{{n}} {{count.toLocaleString()}}</span></div>
  <div class="frame">
   <Axes :x="xr" :y="yr" :x-ticks="ticks(xr)" :y-ticks="ticks(yr)" :xlabel="xlabel" :ylabel="ylabel"/>
   <canvas ref="canvas" width="1400" height="930" @click="pick" :aria-label="xlabel+'と'+ylabel"/>
   <span class="ring" :style="{left:px(index)/7+'%',top:py(index)/4.65+'%'}"/>
  </div>
  <div class="readout">
   <div class="row"><small>点を選択　{{index+1}} / {{x.length.toLocaleString()}}</small>
    <span><button class="link" @click="index=(index+x.length-1)%x.length">前へ</button>　<button class="link" @click="index=(index+1)%x.length">次へ</button></span></div>
   <slot :index="index"/>
  </div>
 </div>
 <p v-else class="empty">該当する組成がありません。条件を変更してください。</p>
</template>
<style scoped>
.frame{position:relative;aspect-ratio:700/465}
.frame :deep(svg),canvas{position:absolute;inset:0;width:100%;height:100%}
.legend{display:flex;flex-wrap:wrap;gap:3px 14px;font-size:13px}
.legend i{display:inline-block;border-radius:50%;width:10px;height:10px;margin-right:5px}
.ring{position:absolute;width:16px;height:16px;transform:translate(-50%,-50%);border-radius:50%;border:2px solid var(--vp-c-text-1);outline:2px solid var(--vp-c-bg);pointer-events:none}
.readout{overflow-wrap:anywhere}
</style>
