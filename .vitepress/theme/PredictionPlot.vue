<script setup>
import {computed,ref,onMounted,onBeforeUnmount,watchEffect} from 'vue'
import {diagnostics} from './prediction-diagnostics.mjs'
const props=defineProps({pairs:Array,active:Number,target:String,labels:Array,colors:Array,compact:Boolean})
const emit=defineEmits(['select'])
const isDark=ref(false)
const mode=ref(false),canvas=ref(),width=ref(380)
const stats=computed(()=>diagnostics(props.pairs))
const selected=computed(()=>props.pairs[props.active]||props.pairs[0])
const fmt=x=>x==null?'—':Number(x.toPrecision(5)).toString()
const layout=computed(()=>{
 const w=width.value,left=w<345?57:68,top=14,size=w-left-24
 const {domain:[lo,hi],errorLimit}=stats.value
 const x=v=>left+size*(v-lo)/(hi-lo)
 const y=v=>top+size*(mode.value ? .5-v/(2*errorLimit):(hi-v)/(hi-lo))
 return {w,left,top,size,x,y,points:props.pairs.map(([a,b])=>mode.value?[x(b),y(b-a)]:[x(a),y(b)])}
})
let observer,theme
onMounted(()=>{
 const update=()=>{isDark.value=document.documentElement.classList.contains('dark')}
 update()
 theme=new MutationObserver(update)
 theme.observe(document.documentElement,{attributes:true,attributeFilter:['class']})
 observer=new ResizeObserver(([e])=>{if(e.contentRect.width)width.value=Math.round(e.contentRect.width)})
 observer.observe(canvas.value)
})
onBeforeUnmount(()=>{observer?.disconnect();theme?.disconnect()})
watchEffect(()=>{
 const el=canvas.value
 if(!el||!stats.value)return
 const dark=isDark.value,{w,left,top,size,x,y,points}=layout.value
 const ctx=el.getContext('2d'),ratio=Math.min(3,window.devicePixelRatio||1)
 el.width=Math.round(w*ratio);el.height=Math.round(w*ratio)
 ctx.scale(ratio,ratio)
 const ink=dark?'#e0e4ec':'#364359',rule=dark?'#424a57':'#dfe5eb'
 const stroke=(a,b,c,d,color)=>{ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()}
 ctx.fillStyle=ink;ctx.font=(w<380?'11':'12')+'px system-ui'
 const [lo,hi]=stats.value.domain,lim=stats.value.errorLimit
 const intervals=w<380?2:4
 for(let i=0;i<=intervals;i++){
  const f=i/intervals,v=lo+(hi-lo)*f,h=mode.value?lim*(2*f-1):v
  const px=x(v),py=y(h)
  stroke(left,py,left+size,py,rule);stroke(px,top,px,top+size,rule)
  ctx.textAlign='right';ctx.fillText(fmt(h),left-7,py+4,left-9)
  ctx.textAlign=i===intervals?'right':'center';ctx.fillText(fmt(v),px+(i===intervals?14:0),top+size+19,size/intervals-2)
 }
 ctx.setLineDash([5,4]);ctx.lineWidth=1.5
 stroke(left,y(mode.value?0:lo),left+size,y(mode.value?0:hi),ink);ctx.setLineDash([])
 const n=points.length,r=n>3000?2:n>600?3:4
 ctx.globalAlpha=n>3000?.42:.76
 const colors=props.colors
 for(let i=0;i<n;i++){
  const [a,b]=points[i]
  ctx.fillStyle=colors?.[i]||(dark?'#62ccc8':'#087d82')
  if(dark&&colors?.[i])ctx.fillStyle="color-mix(in srgb, "+colors[i]+" 72%, white)"
  ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fill()
 }
 ctx.globalAlpha=1
 const [a,b]=points[props.active]||points[0]
 ctx.beginPath();ctx.arc(a,b,r+3,0,Math.PI*2)
 ctx.strokeStyle=dark?'#181b22':'#fff';ctx.lineWidth=4;ctx.stroke()
 ctx.strokeStyle=dark?'#ffc571':'#b44708';ctx.lineWidth=2.4;ctx.stroke()
},{flush:'post'})
function pick(ev){
 const box=canvas.value.getBoundingClientRect()
 const px=ev.clientX-box.left,py=ev.clientY-box.top
 let closest=18**2,index=-1
 layout.value.points.forEach(([x,y],i)=>{
  const d=(px-x)**2+(py-y)**2
  if(d<closest){index=i;closest=d}
 })
 if(index>=0)emit('select',index)
}
</script>
<template>
 <div class="prediction-plot" v-if="stats">
  <div class="choices">
   <button type="button" :aria-pressed="!mode" @click="mode=false">実測・計算値と予測値</button>
   <button type="button" :aria-pressed="mode" @click="mode=true">残差図</button>
  </div>
  <div class="measure">{{target}}　{{stats.n.toLocaleString('ja-JP')}} 件</div>
  <div class="axes">
   <div>縦軸　{{mode?'予測値 − 実測・計算値':'予測値'}}</div>
   <canvas ref="canvas" @click="pick" role="img" :aria-label="target+(mode?'の残差図':'の予測散布図')"/>
   <div class="horizontal">横軸　{{mode?'予測値':'実測・計算値'}}</div>
  </div>
  <div class="guide">{{mode?'破線は差がゼロの位置です。上側は過大予測、下側は過小予測です。':'破線は予測と実測・計算が一致する位置です。'}} 点を選ぶと値を確認できます。</div>
  <div class="measure" v-if="!compact">MAE {{fmt(stats.mae)}}　RMSE {{fmt(stats.rmse)}}　R² {{fmt(stats.r2)}}</div>
  <div class="measure">平均の差 {{fmt(stats.bias)}}　最大絶対誤差 {{fmt(stats.max)}}</div>
  <div class="choices">
   <button type="button" @click="emit('select',stats.worst)">最大誤差の点</button>
   <template v-if="!compact">
    <button type="button" @click="emit('select',(active+stats.n-1)%stats.n)">前へ</button>
    <button type="button" @click="emit('select',(active+1)%stats.n)">次へ</button>
   </template>
  </div>
  <div v-if="!compact" class="values" aria-live="polite">{{labels?.[active]||'評価行 '+(active+1)}}<br>
   実測・計算 {{fmt(selected[0])}}　予測 {{fmt(selected[1])}}　差 {{fmt(selected[1]-selected[0])}}</div>
 </div>
</template>
<style scoped>
.prediction-plot{min-width:0;font:inherit;font-size:14px;line-height:1.65;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;margin:12px 0}
.choices{display:flex;flex-wrap:wrap;gap:6px;margin:9px 0}
.choices button{border:1px solid var(--vp-c-divider);background:var(--vp-c-bg);color:var(--vp-c-text-1);border-radius:6px;padding:6px 11px;font-size:14px;min-height:36px}
.choices button[aria-pressed=true]{background:var(--vp-c-brand-soft);border-color:var(--vp-c-brand-1);color:var(--vp-c-brand-1);font-weight:600}
.axes{width:100%;max-width:470px;margin:6px auto;color:var(--vp-c-text-2);font-size:13px}
.axes canvas{width:100%;aspect-ratio:1;display:block;height:auto;cursor:crosshair}
.horizontal{text-align:center;margin-top:-24px}
.measure{font-weight:550;margin:4px 0}
.guide{color:var(--vp-c-text-2);font-size:13px;margin-bottom:8px}
.values{background:var(--vp-c-bg-soft);padding:10px 14px;border-radius:6px;border-left:3px solid var(--vp-c-brand-1)}
@media(pointer:coarse){.choices button{min-height:44px}}
</style>
