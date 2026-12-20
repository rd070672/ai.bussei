<script setup>
import {computed,ref} from 'vue'
import records from './mc2d-extracted.json'
import {exportCsv} from './supercon.mjs'
const search=ref(''),source=ref(''),max=ref(''),known=ref(false)
const headers=['原表の順番','切り出し構造 UUID','単層の化学式','母結晶の化学式','母結晶の出典','母結晶のID','母結晶の空間群','DF2-C09 (meV/Å²)','rVV10 (meV/Å²)']
const sources=[...new Set(records.map(r=>r[4]?.toUpperCase()).filter(Boolean))].sort()
const rows=computed(()=>records.filter(r=>
 (!known.value||r[2])&&(!source.value||r[4]?.toUpperCase()===source.value)
 &&(max.value===''||r[7]<=max.value)
 &&r.slice(0,7).join(' ').toLowerCase().includes(search.value.normalize('NFKC').trim().toLowerCase()))
 .sort((a,b)=>a[7]-b[7]))
function download(){
 exportCsv('mc2d-extracted',[[...headers,'出典','ライセンス','加工'],...rows.value.map(r=>[...r,
  'D. Campi et al. 10.24435/materialscloud:36-nd','https://creativecommons.org/licenses/by/4.0/',
  'Bussei Data & AI 最適化後UUIDのない記録を抽出、結合エネルギーを eV/Å² から meV/Å² に換算'])])
}
</script>
<template>
 <div>
  <p class="small">最適化後の UUID がない記録です。単層の化学式は8件のみ収録されています。母結晶と単層を区別し、結合エネルギー（DF2-C09）の小さい順に表示します。</p>
  <div class="controls">
   <label>化学式・ID・空間群<input v-model="search" type="search" placeholder="例　LaBr"></label>
   <label>母結晶の出典<select v-model="source"><option value="">すべて</option><option v-for="s in sources" :key="s">{{s}}</option></select></label>
   <label>DF2-C09 上限 (meV/Å²)<input v-model.number="max" type="number" step="any"></label>
   <label><span><input v-model="known" type="checkbox"> 単層の化学式あり</span></label>
  </div>
  <div class="row"><b role="status">{{rows.length}} 件</b><button class="export" :disabled="!rows.length" @click="download">絞り込み結果をCSVで保存</button></div>
  <div class="tabular" tabindex="0" aria-label="MC2D 追加記録">
   <table><thead><tr><th v-for="i in [2,7,8,3,4,5,6,1,0]" :key="i">{{headers[i]}}</th></tr></thead>
    <tbody><tr v-for="r in rows" :key="r[1]"><td v-for="i in [2,7,8,3,4,5,6,1,0]" :key="i">{{r[i]==null?'—':i>=7?Number(r[i].toPrecision(6)):r[i]}}</td></tr></tbody>
   </table>
  </div>
 </div>
</template>
