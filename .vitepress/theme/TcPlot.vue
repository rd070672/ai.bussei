<script setup>
import {onMounted,onUnmounted,ref,watch} from 'vue'
import {systems} from './supercon.mjs'
import {useData} from 'vitepress'
const props=defineProps({points:Array,feature:String,selected:Number})
const emit=defineEmits(['select'])
const {isDark}=useData()
const canvas=ref()
let observer,pixels=[]
const tick=x=>Number(x.toPrecision(3)).toString()
function render(){
 const el=canvas.value
 if(!el||!el.clientWidth)return
 const w=el.clientWidth,h=el.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1)
 el.width=w*dpr;el.height=h*dpr
 const c=el.getContext('2d');c.scale(dpr,dpr)
 pixels=[]
 const pts=props.points
 if(!pts.length)return
 const left=44,right=w-30,top=28,bottom=h-35
 let lo=Infinity,hi=-Infinity,peak=0
 for(const p of pts){lo=Math.min(lo,p.x);hi=Math.max(hi,p.x);peak=Math.max(peak,p.tc)}
 if(lo===hi){lo-=1;hi+=1}
 peak=Math.ceil(peak/5)*5
 const x=v=>left+(v-lo)/(hi-lo)*(right-left), y=v=>bottom-v/peak*(bottom-top)
 c.font='12px "Segoe UI",sans-serif'
 c.fillStyle=isDark.value?'#d1d5db':'#495466'
 c.strokeStyle=isDark.value?'#383943':'#e4e5ea'
 c.fillText('Tc (K)',4,14)
 const ticks=w<450?3:5
 for(let i=0;i<=5;i++){
  const a=peak*i/5,b=y(a)
  c.beginPath();c.moveTo(left,b);c.lineTo(right,b);c.stroke()
  c.textAlign='right';c.fillText(tick(a),left-7,b+4)
 }
 c.textAlign='center'
 for(let i=0;i<=ticks;i++){
  const a=lo+(hi-lo)*i/ticks
  c.fillText(tick(a),x(a),bottom+21,(right-left)/ticks-2)
 }
 c.globalAlpha=pts.length>800?.58:.82
 for(const p of pts){
  c.fillStyle=systems[p.system][isDark.value?2:1]
  const a=x(p.x),b=y(p.tc)
  c.beginPath();c.arc(a,b,2.25,0,2*Math.PI);c.fill()
  pixels.push([a,b,p.id])
 }
 c.globalAlpha=1
 const mark=pixels.find(pt=>pt[2]===props.selected)
 if(mark){
  c.strokeStyle=isDark.value?'white':'#151a29';c.lineWidth=2
  c.beginPath();c.arc(mark[0],mark[1],6,0,2*Math.PI);c.stroke()
 }
}
function select(e){
 let best=18*18,id
 for(const [a,b,i] of pixels){
  const d=(a-e.offsetX)**2+(b-e.offsetY)**2
  if(d<=best){best=d;id=i}
 }
 if(id!=null)emit('select',id)
}
watch([()=>props.points,()=>props.selected,isDark],render,{flush:'post'})
onMounted(()=>{observer=new ResizeObserver(render);observer.observe(canvas.value);render()})
onUnmounted(()=>observer?.disconnect())
</script>
<template>
 <canvas ref="canvas" @click="select" role="img" :aria-label="feature+' と転移温度の散布図。各点の値は下の表でも確認できます。'"/>
</template>
<style scoped>
canvas{width:100%;height:clamp(290px,29vw,395px);display:block;cursor:crosshair}
</style>
