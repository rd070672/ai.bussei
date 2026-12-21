<script setup>
import SourceZip from './SourceZip.vue'
import {computed,ref,watch} from 'vue'
import {associations} from './alloy-features.mjs'
import {save} from './research.mjs'
import PropertyChart from './PropertyChart.vue'
const props=defineProps({archiveKey:String,sourceRefs:Array,data:Object,target:String,y:Array,groups:Array,formulas:Array,exclude:{type:Array,default:()=>[]}})
const metric=ref('rho'),order=ref('absolute'),selected=ref(''),filter=ref('')
const scores=computed(()=>props.data.header.flatMap((name,j)=>{
 if(props.exclude.includes(name))return []
 const s=associations(props.data.rows.map(r=>r[j]),props.y)
 return s?[{name,j,...s}]:[]
}))
const sorted=computed(()=>{
 const val=r=>order.value==='absolute'?Math.abs(r[metric.value]):r[metric.value]*(order.value==='positive'?1:-1)
 return scores.value.filter(r=>(order.value==='absolute'||val(r)>0)&&r.name.toLowerCase().includes(filter.value.trim().toLowerCase())).sort((a,b)=>val(b)-val(a))
})
watch([metric,order,filter,()=>props.target],()=>selected.value='')
const active=computed(()=>sorted.value.find(v=>v.name===selected.value)??sorted.value[0])
const shown=computed(()=>active.value?.indices||[])
const fmt=x=>Number.isFinite(x)?x.toFixed(3):'—'
function exportStats(send=save){
 send(props.archiveKey||'correlations',['target','feature','n','Pearson_r','Spearman_rho'],sorted.value.map(s=>[props.target,s.name,s.n,s.r,s.rho]),'Pearson and Spearman correlation coefficients',props.sourceRefs)
}
</script>
<template>
 <div class="feature-inspect">
  <div class="ms-line">
   <label>相関係数<select v-model="metric"><option value="rho">Spearman ρ</option><option value="r">Pearson r</option></select></label>
   <label>並び順<select v-model="order"><option value="absolute">絶対値順</option><option value="positive">正の相関</option><option value="negative">負の相関</option></select></label>
   <label>特徴量を絞る<input v-model="filter" type="search" placeholder="例　moment"></label>
   <button class="link" :disabled="!sorted.length" @click="exportStats()">相関 CSV ↓</button><SourceZip v-if="archiveKey" :output="exportStats" :disabled="!sorted.length"/>
  </div>
  <div v-if="active" class="ms-grid">
   <section class="scrolltable" aria-label="相関ランキング">
    <table><thead><tr><th>特徴量（{{sorted.length}}）</th><th>n</th><th>r</th><th>ρ</th></tr></thead>
     <tbody><tr v-for="s in sorted" :key="s.j" :class="{active:s===active}">
      <td><button class="link" :aria-pressed="s===active" @click="selected=s.name">{{s.name}}</button></td><td>{{s.n}}</td><td>{{fmt(s.r)}}</td><td>{{fmt(s.rho)}}</td>
     </tr></tbody>
    </table>
   </section>
   <section>
    <b>{{active.name}} × {{target}}</b>
    <PropertyChart :x="shown.map(i=>data.rows[i][active.j])" :y="shown.map(i=>y[i])" :groups="shown.map(i=>groups[i])" :xlabel="active.name" :ylabel="target" v-slot="{index}">
     <b>{{formulas[shown[index]]}}</b>　x {{fmt(data.rows[shown[index]]?.[active.j])}}　y {{fmt(y[shown[index]])}}
    </PropertyChart>
   </section>
  </div>
  <p v-else>条件に合う特徴量がありません。欠測を除き、両変数に変動のある 4 件以上が必要です。</p>
  <p class="lab-note">行を選ぶと散布図を切り替えられます。n は両方の値がある件数です。相関順位は探索用です。多数の指標の比較や材料系の偏りでも大きな値が現れます。</p>
 </div>
</template>
<style scoped>
.feature-inspect .scrolltable{overflow:auto;max-height:415px;margin:0}
.feature-inspect th{position:sticky;top:0;z-index:1}
.active{background:var(--wash)}
.feature-inspect .ms-grid{gap:24px;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr)}
@media(max-width:840px){.feature-inspect .ms-grid{grid-template-columns:minmax(0,1fr)}.feature-inspect .scrolltable{max-height:245px}.feature-inspect :is(th,td){padding:7px 4px;font-size:12px}.feature-inspect table{table-layout:fixed}.feature-inspect :is(td,th):first-child{width:52%;white-space:normal}.feature-inspect td .link{font-size:12px;white-space:normal;overflow-wrap:anywhere;text-align:left}.feature-inspect :is(th,td):nth-child(2){width:12%}}
</style>
