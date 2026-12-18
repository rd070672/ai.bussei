<script setup>
import {computed} from 'vue'
const p=defineProps({x:Array,y:Array,xlabel:String,ylabel:String,log:Boolean,xTicks:Array,yTicks:Array,logY:Boolean})
const scale=(v,[a,b])=>(v-a)/(b-a||1)
const sx=v=>80+574*scale(v,p.x),sy=v=>390-345*(p.logY?scale(Math.log10(v),p.y.map(Math.log10)):scale(v,p.y))
const ticks=([a,b],n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
const xt=computed(()=>p.xTicks||ticks(p.x,p.log?p.x[1]-p.x[0]:5))
const yt=computed(()=>p.yTicks||ticks(p.y,5))
const fmt=v=>Number(v.toPrecision(4)).toLocaleString('en-US',{maximumSignificantDigits:4,notation:Math.abs(v)>99999?'scientific':'standard'})
</script>
<template>
 <svg viewBox="0 0 700 465" role="img" :aria-label="ylabel+' / '+xlabel">
  <text x="80" y="23" font-weight="600">{{ylabel}}</text>
  <text x="367" y="458" text-anchor="middle">{{xlabel}}</text>
  <g v-for="v in xt" :key="'x'+v">
   <path :d="'M'+sx(v)+' 45v345'" class="mesh"/>
   <text :x="sx(v)" y="418" text-anchor="middle">{{log?'10':fmt(v)}}<tspan v-if="log" dy="-7" font-size="75%">{{v}}</tspan></text>
  </g>
  <g v-for="v in yt" :key="'y'+v">
   <path :d="'M80 '+sy(v)+'h574'" class="mesh"/>
   <text x="71" :y="sy(v)+6" text-anchor="end">{{fmt(v)}}</text>
  </g>
  <slot :sx="sx" :sy="sy"/>
 </svg>
</template>
