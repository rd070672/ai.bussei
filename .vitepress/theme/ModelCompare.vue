<script setup>
import {computed,ref} from 'vue'
import data from './comparisons.json'
import {save} from './research.mjs'
const props=defineProps({generation:Boolean})
const gen=props.generation
const metrics=gen?{msun:'MSUN (%)',sun:'SUN (%)',count:'SUN 件数',novel:'新規 (%)',unique:'一意 (%)',valid:'妥当 (%)',stable:'安定 (%)',metastable:'準安定 (%)'}:{f1:'F1',precision:'適合率',recall:'再現率',mae:'MAE (meV/atom)',params:'パラメータ数',missing:'予測欠損数'}
const keys=Object.keys(metrics),key=ref(keys[0]),filter=ref(''),q=ref('')
const rows=gen?data.generation:data.mlip
const classify=r=>gen?(r.relaxed?'生成時に緩和あり':'その他'):r.training
const types=[...new Set(rows.map(classify))]
const smaller=computed(()=>['mae','params','missing'].includes(key.value))
const list=computed(()=>rows.filter(r=>(!filter.value||classify(r)===filter.value)&&r.name.toLowerCase().includes(q.value.trim().toLowerCase())).sort((a,b)=>(smaller.value?1:-1)*(a[key.value]-b[key.value])))
const max=computed(()=>Math.max(1,...rows.map(r=>r[key.value])))
function fmt(r,k){return ['params','count','missing'].includes(k)?r[k].toLocaleString('ja-JP'):gen?r[k].toFixed(1):k==='mae'?r[k]:r[k].toFixed(3)}
function download(){
 const cols=['name','training','n',...(gen?['relaxed']:[]),...keys,...(gen?[]:['article']),'source']
 save(gen?'generation':'mlip',cols.map(k=>metrics[k]||k),list.value.map(r=>cols.map(k=>r[k])))
}
</script>
<template>
 <div class="controls">
  <label>評価指標<select v-model="key"><option v-for="k in keys" :key="k" :value="k">{{metrics[k]}}</option></select></label>
  <label>{{gen?'生成手順':'学習データ'}}<select v-model="filter"><option value="">すべて</option><option v-for="t in types" :key="t">{{t}}</option></select></label>
  <label>モデル名<input type="search" v-model="q" :placeholder="gen?'例　MatterGen':'例　MACE'"></label>
  <button class="export push" :disabled="!list.length" @click="download">比較表をCSVで保存</button>
 </div>
 <p class="small">{{list.length}} / {{rows.length}} モデル　{{metrics[key]}} の{{smaller?'小さい':'大きい'}}順。棒の長さは値の大きさを示します。</p>
 <p v-if="gen" class="small">評価数は CrystalFormer が1,000構造、ほかは各2,500構造。SUN は安定・一意・新規の3条件、MSUN は安定の代わりに準安定を条件とした割合です。</p>
 <p v-if="!list.length" class="panel">該当するモデルがありません。<button class="link" @click="q='';filter=''">絞り込みを解除</button></p>
 <template v-else>
  <div class="bars">
   <div class="measure" v-for="r in list" :key="r.name">
    <b>{{r.name}}</b><span><i :style="{width:100*r[key]/max+'%'}"></i></span><strong>{{fmt(r,key)}}</strong>
   </div>
  </div>
  <div class="tabular" tabindex="0" aria-label="指標別の比較表">
   <table><thead><tr><th>モデル</th><th>評価数</th><th v-for="k in keys" :key="k"><button class="link" @click="key=k">{{metrics[k]}} {{key===k?(smaller?'↑':'↓'):''}}</button></th><th>{{gen?'生成手順':'学習データ'}}</th><th>出典</th></tr></thead>
   <tbody><tr v-for="r in list" :key="r.name"><td>{{r.name}}</td><td>{{r.n.toLocaleString('ja-JP')}}</td><td v-for="k in keys" :class="{marked:k===key}" :key="k">{{fmt(r,k)}}</td><td>{{classify(r)}}</td><td><a :href="r.source">{{gen?'表1':'評価値'}}</a>　<a v-if="!gen" :href="r.article">原論文</a></td></tr></tbody></table>
  </div>
 </template>
</template>
<style scoped>
.bars{display:grid;gap:8px;margin:20px 0 26px}
.measure{display:grid;grid-template-columns:165px 1fr 105px;align-items:center;gap:12px;font-size:14px}
.measure span{height:10px;background:var(--wash);border-radius:3px}
.measure i{display:block;height:100%;background:var(--accent);border-radius:3px}
.measure strong{text-align:right}
@media(max-width:600px){.measure{grid-template-columns:103px 1fr 76px;gap:6px;font-size:12px}}
</style>
