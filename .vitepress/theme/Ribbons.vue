<script setup>
import MlLink from './MlLink.vue'
import {ref,computed,watch} from 'vue'
import {unique,save,fmt} from './research.mjs'
import Axes from './Axes.vue'
const {data}=defineProps({data:Array})
const sample=r=>r[0]+' · '+r[1]+' µm'
const samples=unique(data.map(sample)),enabled=ref([...samples])
const level=ref(null),key=ref(4),focus=ref(null)
const levels=unique(data.map(r=>r[2]).filter(v=>v!=null)).sort((a,b)=>a-b)
const fields={4:'透磁率の実部 μ′',5:'透磁率の虚部 μ″',6:'磁気損失（J/m³）'}
const series=computed(()=>samples.map((name,i)=>({name,group:'group-'+'ABCD'[i],points:data.filter(r=>sample(r)===name&&level.value===r[2]).sort((a,b)=>a[3]-b[3])})))
const selected=computed(()=>series.value.filter(s=>enabled.value.includes(s.name)&&s.points.length))
const rows=computed(()=>selected.value.flatMap(s=>s.points))
const x=r=>Math.log10(r[3])
const domain=computed(()=>[Math.floor(Math.min(...rows.value.map(x))),Math.ceil(Math.max(...rows.value.map(x)))])
const range=computed(()=>{
 const v=rows.value.map(r=>r[key.value])
 return [Math.min(0,...v),Math.max(...v)*1.04]
})
const points=(s,sx,sy)=>s.points.map(r=>sx(x(r)).toFixed(2)+','+sy(r[key.value]).toFixed(2)).join(' ')
watch(level,()=>{if(level.value===null&&key.value===6)key.value=4})
watch([rows,key],()=>{focus.value=null})
const picked=computed(()=>focus.value||rows.value[0])
function nearest(e,s){
 const root=e.target.ownerSVGElement
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse())
 const [a,b]=domain.value,log=a+(p.x-80)/574*(b-a)
 focus.value=s.points.reduce((u,v)=>Math.abs(x(u)-log)<Math.abs(x(v)-log)?u:v)
}
function output(write=save){
 write('ribbons',['material','thickness_um','Jp_mT','frequency_Hz','mu_real','mu_imag','loss_J_m3','file','line','method'],rows.value.map(r=>[...r,level.value==null?'VNA':'fluxmetric']),'Bussei.jp / selected frequencies and samples, source file and line retained')
}
</script>
<template>
 <div class="controls">
  <label>測定法・励磁条件<select v-model="level"><option :value="null">伝送線路法（VNA）</option><option v-for="n in levels" :key="n" :value="n">磁束計法　Jp = {{n}} mT</option></select></label>
  <label>縦軸<select v-model="key"><option v-for="j in level===null?[4,5]:[4,5,6]" :key="j" :value="j">{{fields[j]}}</option></select></label>
  <span>{{fmt(rows.length)}} 点</span><button class="export push" @click="output()" :disabled="!rows.length">測定値をCSVで保存</button>
  <MlLink :output="output" :disabled="!rows.length"/>
 </div>
 <div class="workspace">
  <section class="chart">
   <div class="checks"><label v-for="s in series" :key="s.name" :class="s.group"><input type="checkbox" v-model="enabled" :value="s.name" :disabled="!s.points.length"><i/>{{s.name}}{{s.points.length?'':'（記録なし）'}}</label></div>
   <Axes v-if="rows.length" :x="domain" :y="range" xlabel="周波数（Hz）" :ylabel="fields[key]" log v-slot="{sx,sy}">
    <g v-for="s in selected" :key="s.name" :class="s.group">
     <polyline :points="points(s,sx,sy)" fill="none" stroke="var(--point)" stroke-width="2.6"/>
     <polyline :points="points(s,sx,sy)" fill="none" stroke="transparent" stroke-width="14" style="cursor:crosshair" @pointermove="nearest($event,s)" @click="nearest($event,s)"/>
    </g>
    <circle :cx="sx(x(picked))" :cy="sy(picked[key])" r="5" fill="currentColor" pointer-events="none"/>
   </Axes>
   <p v-else class="empty">現在の条件では表示できる試料がありません。<button class="link" @click="enabled=series.filter(s=>s.points.length).map(s=>s.name)">測定値のある試料をすべて選択</button></p>
   <p class="hint">線に触れると最も近い測定周波数の値を表示します。線は測定点を順につないでいます。</p>
  </section>
  <aside class="detail">
   <template v-if="picked">
    <h3>{{sample(picked)}}</h3>
    <dl>
     <div><dt>周波数</dt><dd>{{fmt(picked[3])}} Hz</dd></div>
     <div v-for="j in [4,5,6]" :key="j"><dt>{{fields[j]}}</dt><dd>{{picked[j]===null?'記録なし':Number(picked[j].toPrecision(6))}}</dd></div>
    </dl>
   </template>
   <h4>試料と測定条件</h4>
   <p class="small">Co67 は Co基非晶質合金、FINEMET は Fe基ナノ結晶合金です。試料名の後に板厚を示しています。</p>
   <p class="small">伝送線路法はベクトルネットワークアナライザ（VNA）で複素透磁率を測定しています。損失は磁束計法を選ぶと表示できます。測定されていない値はCSVの空欄です。</p>
  </aside>
 </div>
</template>
