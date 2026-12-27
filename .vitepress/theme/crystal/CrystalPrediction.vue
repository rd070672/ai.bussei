<script setup>
import ValidationPlots from './ValidationPlots.vue'
import {computed,onMounted,onUnmounted,ref,shallowRef} from 'vue'
import {methods,mae,training,validation,examples,parse,networks,predict} from './predict.mjs'
import structureURL from './structure.bin?url'
import stabilityURL from './stability.bin?url'
const names={nn:'ニューラルネットワーク',ridge:'リッジ回帰',quadratic:'二次回帰'}
const properties=[
 ['バンドギャップ','eV',3],['磁気モーメント密度の絶対値','μB/Å³',5],['体積弾性率','GPa',2],
 ['形成エネルギー','eV/atom',3],['凸包からの距離','meV/atom',2],['せん断弾性率','GPa',2],['ヤング率','GPa',2],['ポアソン比','',4]
]
const method=ref('nn'),text=ref(examples.NaCl),cell=shallowRef(null),nets=shallowRef(null),failed=ref(false)
const format=(v,p)=>Number.isFinite(v)?v.toFixed(p):'—'
const values=computed(()=>Object.fromEntries(methods.map(key=>[key,cell.value&&(key!=='nn'||nets.value)?predict(cell.value,key,nets.value):[]])))
function apply(input){
 text.value=input
 try{cell.value=parse(input)}catch{cell.value=null}
}
function incoming(){
 const hash=location.hash
 if(hash.startsWith('#poscar=')){
   try{apply(decodeURIComponent(hash.slice(8)))}catch{apply('')}
 }else if(!hash)apply(examples.NaCl)
}
async function load(){
 failed.value=false
 try{
   nets.value=await networks(async key=>{
     const res=await fetch(key==='structure'?structureURL:stabilityURL)
     if(!res.ok)throw Error('download')
     return res.arrayBuffer()
   })
 }catch{failed.value=true}
}
onMounted(()=>{incoming();window.addEventListener('hashchange',incoming);load()})
onUnmounted(()=>window.removeEventListener('hashchange',incoming))
</script>
<template>
<div class="crystal-predict">
 <div class="grid-two">
  <section>
   <h2>結晶構造を入力</h2>
   <div class="examples"><button v-for="(sample,key) in examples" :key="key" class="secondary" @click="apply(sample)">{{key}}</button></div>
   <label for="prediction-cell">POSCAR · Direct</label>
   <textarea id="prediction-cell" :value="text" rows="11" spellcheck="false" maxlength="16000" @input="apply($event.target.value)"></textarea>
   <p class="hint">元素名を含む分率座標で、完全占有の 20 原子までのセルを入力します。</p>
   <p v-if="!cell" role="alert">格子、原子数、分率座標と最短原子間距離（1 Å 以上）を確認してください。</p>
   <a href="https://tools.bussei.jp/tools/crystal-ai">Tools で結晶構造を生成する →</a>
  </section>
  <section>
   <h2>予測モデルを選択</h2>
   <select id="prediction-model" v-model="method" aria-label="予測モデル"><option v-for="m in methods" :key="m" :value="m">{{names[m]}}</option></select>
   <p v-if="failed" role="alert">ニューラルネットワークを読み込めませんでした。 <button class="secondary" @click="load">再試行</button></p>
   <div v-if="cell" aria-live="polite">
    <h3>{{cell.formula}} · {{cell.atom.length}} <span>原子</span></h3>
    <p class="hint"><span>セルから計算した密度</span>　{{format(cell.density,3)}} g/cm³</p>
    <div class="prediction" v-for="([name,unit,p],i) in properties" :key="name">
     <span>{{name}}</span><strong>{{format(values[method][i],p)}} {{unit}}</strong>
    </div>
    <p class="hint">未学習の元素を含む場合は該当する予測値を表示しません。</p>
   </div>
  </section>
 </div>
 <ValidationPlots :method="method" :names="names" :properties="properties" @select="method=$event"/>
 <h2>予測値と検証誤差の比較</h2>
 <p>各モデルの上段は入力構造の予測値、下段は検証用データの平均絶対誤差です。</p>
 <div class="tabular">
  <table><thead><tr><th>物性</th><th v-for="m in methods" :key="m"><button @click="method=m" :aria-pressed="method===m">{{names[m]}}</button></th><th>学習数</th><th>検証数</th></tr></thead>
  <tbody><tr v-for="([name,unit,p],i) in properties" :key="name">
   <td><span>{{name}}</span><br>{{unit}}</td>
   <td v-for="m in methods" :key="m" :class="{marked:method===m}">{{format(values[m][i],p)}}<br><small>MAE {{format(mae(m)[i],p)}}</small></td>
   <td>{{training[i].toLocaleString()}}</td><td>{{validation[i].toLocaleString()}}</td>
  </tr></tbody></table>
 </div>
</div>
</template>
<style scoped>
.crystal-predict h2{font-size:1.2rem;margin:22px 0 12px}
.crystal-predict section{min-width:0;padding:0 18px 16px;border-radius:14px;border:1px solid var(--line)}
.crystal-predict select{width:100%;padding:10px 12px;border-radius:8px;background:var(--wash);font-size:16px;color:inherit}
.crystal-predict .examples,.prediction{display:flex;gap:10px;margin-bottom:12px}
.prediction{justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:8px;font-size:15px}
.prediction strong{white-space:nowrap}
.crystal-predict a,.crystal-predict button[aria-pressed=true]{color:var(--vp-c-brand-1);text-decoration:underline}
.crystal-predict textarea{margin-top:6px;white-space:pre;overflow:auto}
.crystal-predict small{color:var(--muted)}
@media(max-width:760px){.crystal-predict .grid-two{grid-template-columns:1fr}.prediction{flex-wrap:wrap}.crystal-predict .tabular :is(th,td):first-child{white-space:normal;min-width:115px;max-width:140px}}
</style>