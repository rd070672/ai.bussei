<script setup>
import {ref,shallowRef,computed,onMounted,watch} from 'vue'
import {useData} from 'vitepress'
import StudyTrail from './StudyTrail.vue'
import References from './References.vue'
import MlLink from './MlLink.vue'
import {mpLabel,mpTables,fieldNames} from './mp-tables.mjs'
import {save,fmt} from './research.mjs'
const props=defineProps({dataset:String,legacy:String,legacyUrl:String})
const {page}=useData()
const key=props.dataset,spec=mpTables[key]
const data=shallowRef(null),error=ref(false)
const old=ref(false),query=ref(''),order=ref(''),sort=ref(spec.target),desc=ref(true),limit=ref(30)
const orders={FM:'強磁性',FiM:'フェリ磁性',AFM:'反強磁性',NM:'非磁性'}
const columns=computed(()=>data.value?.header||[])
const indices=computed(()=>columns.value.map((_,i)=>i).filter(i=>i>=2))
const fields=computed(()=>[...indices.value].sort((a,b)=>(b>=9)-(a>=9)))
const rows=computed(()=>{
 if(!data.value)return []
 const i=columns.value.indexOf(sort.value),j=columns.value.indexOf('ordering'),q=query.value.trim().toLowerCase()
 return data.value.rows.filter(r=>(!order.value||r[j]===order.value)&&(!q||r[0].includes(q)||r[1].toLowerCase().includes(q))).sort((a,b)=>{
  if(a[i]==null||b[i]==null)return +(a[i]==null)-+(b[i]==null)
  return (a[i]-b[i])*(desc.value?-1:1)
 })
})
watch(rows,()=>limit.value=30)
async function load(){
 error.value=false
 try{
  const res=await fetch('/data/'+spec.file+'.json')
  if(!res.ok)throw Error()
  data.value=await res.json()
 }catch{error.value=true}
}
onMounted(load)
const exportRows=(send=save)=>send(key,columns.value,rows.value,spec.note)
</script>
<template>
 <div v-if="old">
  <div class="bussei-frame return"><button @click="old=false">{{mpLabel}} に切り替える →</button></div>
  <slot/>
 </div>
 <main v-else class="bussei-frame explorer lab">
  <StudyTrail :name="spec.page"/>
  <header class="heading"><h1>{{page.title}}</h1></header>
  <div class="versions" v-if="legacy">
   <strong>{{mpLabel}}</strong>
   <a v-if="legacyUrl" :href="legacyUrl">{{legacy}} を開く →</a>
   <button v-else @click="old=true">{{legacy}} を開く →</button>
  </div>
  <References :entries="[key]" details/>
  <p>{{spec.note}}</p>
  <p v-if="error" role="alert">読み込めませんでした。<button class="link" @click="load">再試行</button></p>
  <p v-else-if="!data" role="status">計算値を読み込んでいます…</p>
  <template v-else>
   <div class="controls">
    <label>化学式・材料ID<input type="search" v-model="query" placeholder="例　Fe、mp-"></label>
    <label v-if="key==='magnetic-order'">磁気秩序<select v-model="order"><option value="">すべて</option><option v-for="(label,k) in orders" :key="k" :value="k">{{label}}（{{k}}）</option></select></label>
    <label>並べ替え<select v-model="sort"><option v-for="i in fields.filter(i=>columns[i]!=='ordering')" :key="i" :value="columns[i]">{{fieldNames[columns[i]]}}</option></select></label>
    <button class="link" @click="desc=!desc">{{desc?'大きい順 ↓':'小さい順 ↑'}}</button>
   </div>
   <div class="row results">
    <strong role="status">{{fmt(rows.length)}} / {{fmt(data.rows.length)}} 件</strong>
    <button class="link" :disabled="!rows.length" @click="exportRows()">選択結果をCSVで保存</button>
    <MlLink :output="exportRows" :disabled="rows.length<3"/>
   </div>
   <div class="scrolltable">
    <table>
     <thead><tr><th>化学式・材料ID</th><th v-for="i in fields" :key="i">{{fieldNames[columns[i]]}}</th></tr></thead>
     <tbody><tr v-for="r in rows.slice(0,limit)" :key="r[0]">
      <td><a :href="'https://materialsproject.org/materials/'+r[0]">{{r[1]}}<br><small>{{r[0]}} ↗</small></a></td>
      <td v-for="i in fields" :key="i">{{typeof r[i]==='number'?+r[i].toPrecision(6):r[i]??'—'}}</td>
     </tr></tbody>
    </table>
   </div>
   <p class="lab-note">表の「—」は欠測値です。CSVと機械学習には絞り込み結果の全行を渡します。</p>
   <button v-if="limit<rows.length" class="link" @click="limit+=30">次の30件を表示</button>
   <a class="link" :href="'/local?data='+key">　全件から前処理を始める →</a>
  </template>
 </main>
</template>
<style scoped>
.versions,.return{display:flex;gap:8px 24px;flex-wrap:wrap;margin-top:18px;font-size:14px}
.versions button,.return button,td a{color:var(--vp-c-brand-1)}
.return{padding-top:24px}
.scrolltable{max-height:560px} .results{gap:6px 18px;justify-content:flex-start}.results strong{margin-right:auto}
.scrolltable th{position:sticky;top:0;z-index:1}
.scrolltable td:first-child,.scrolltable th:first-child{position:sticky;left:0;text-align:left;min-width:130px;max-width:160px;white-space:normal;overflow-wrap:anywhere}
.scrolltable td:first-child{background:var(--vp-c-bg)}
.scrolltable th:first-child{z-index:2}
</style>
