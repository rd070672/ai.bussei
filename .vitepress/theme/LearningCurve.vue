<script setup>
import {computed} from 'vue'
const props=defineProps({points:Array,target:String})
const high=computed(()=>Math.max(...props.points.flatMap(p=>[p.train,p.test]))||1)
const x=n=>54+222*(n-props.points[0].n)/(props.points.at(-1).n-props.points[0].n||1)
const y=e=>139-120*e/high.value
const path=key=>props.points.map(p=>[x(p.n),y(p[key])].join(',')).join(' ')
const number=n=>Number(n.toPrecision(4))
</script>
<template>
 <section class="learning">
  <h3>学習曲線</h3>
  <p>縦軸　MAE（{{target}}）　横軸　学習行数</p>
  <template v-if="points.length>1">
   <p><b class="test">● 評価</b>　<b class="train">■ 学習</b></p>
   <svg viewBox="0 0 305 168" role="img" aria-label="学習行数と学習・評価MAE">
    <g v-for="f in [0,.5,1]" :key="f">
     <path :d="'M54 '+y(f*high)+'h222'" stroke="currentColor" opacity=".2"/>
     <text x="48" :y="y(f*high)+4" text-anchor="end">{{number(f*high)}}</text>
    </g>
    <polyline class="train" :points="path('train')" stroke="currentColor" stroke-dasharray="5 3" fill="none"/>
    <polyline class="test" :points="path('test')" stroke="currentColor" fill="none"/>
    <g v-for="p in points" :key="p.n">
     <rect class="train" :x="x(p.n)-3" :y="y(p.train)-3" width="6" height="6" fill="currentColor"/>
     <circle class="test" :cx="x(p.n)" :cy="y(p.test)" r="3.5" fill="currentColor"/>
    </g>
    <text v-for="p in [points[0],points.at(-1)]" :key="p.n" :x="x(p.n)" y="158" text-anchor="middle">{{p.n}}</text>
   </svg>
   <table><thead><tr><th>学習行数</th><th>学習 MAE</th><th>評価 MAE</th></tr></thead>
   <tbody><tr v-for="p in points" :key="p.n"><td>{{p.n}}</td><td>{{number(p.train)}}</td><td>{{number(p.test)}}</td></tr></tbody></table>
   <p>評価用の行を固定し、学習グループを段階的に増やしました。学習誤差だけが小さく、評価誤差が大きいままなら、過学習や学習範囲の偏りを確認してください。</p>
  </template>
  <p v-else>学習曲線に必要な2点を得られませんでした。</p>
  <p>学習用が10行未満、目的変数が一定、または収束を確認できない条件は除いています。</p>
 </section>
</template>
<style scoped>
.learning{margin-top:16px;border-top:1px solid var(--vp-c-divider);padding-top:12px;overflow-wrap:anywhere}
.learning p{font-size:13px;line-height:1.65;margin:6px 0}
.learning svg{display:block;width:100%;max-width:480px;margin:auto}
.learning svg text{fill:var(--vp-c-text-1);font:11px system-ui}
.learning polyline{stroke-width:2}
.test{color:var(--vp-c-brand-1)}
.train{color:var(--vp-c-text-2)}
.learning table{font-size:13px;width:100%;font-variant-numeric:tabular-nums;text-align:right}
.learning :is(td,th){padding:4px}
</style>
