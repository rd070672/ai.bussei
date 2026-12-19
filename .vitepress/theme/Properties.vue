<script setup>
import MlLink from './MlLink.vue'
import {computed,ref,watch} from 'vue'
import Axes from './Axes.vue'
import {unique,save,fmt} from './research.mjs'
import {specs,labels,pareto,bounds,matches,usable,ticks} from './properties.mjs'
const {data,name}=defineProps({data:Array,name:String})
const spec=specs[name],group=spec.group
const index=ref(0),query=ref(''),filter=ref(''),temperature=ref(''),pin=ref(''),selected=ref(null)
const view=computed(()=>spec.views[index.value])
const x=computed(()=>view.value[1]),y=computed(()=>view.value[2])
const groups=unique(data.map(group))
const color=r=>'group-'+['A','D','B'][groups.indexOf(group(r))]
const subset=computed(()=>data.filter(r=>
 (!filter.value||group(r)===filter.value)&&(!temperature.value||r.T_K===temperature.value)
 &&(!pin.value||pin.value===r.formula)&&matches(r,query.value,name)))
const rows=computed(()=>subset.value.filter(r=>usable(r,x.value,y.value)))
const current=computed(()=>rows.value.find(r=>r.row===selected.value)||rows.value[0])
const fields=unique(spec.views.flatMap(v=>v.slice(1,3)))
if(name==='steel')fields.push('yield_ratio','Ni_wt_pct')
if(name==='thermoelectric')fields.push('sigma_S_cm')
const front=computed(()=>name==='steel'&&!index.value?pareto(rows.value):[])
const rules=computed(()=>name==='heusler'&&!index.value?[['フル',24],['ハーフ',18]].filter(([g])=>!filter.value||filter.value===g):[])
const logScale=ref(true)
const logY=computed(()=>y.value==='epsilon_static'&&logScale.value)
const xr=computed(()=>x.value==='Nv'?[10,40]:x.value==='T_K'?[250,1050]:bounds(rows.value,x.value))
const yr=computed(()=>logY.value?[1,300]:x.value==='Nv'?[0,10]:bounds(rows.value,y.value))
const order=ref(''),limit=ref(25)
const sorted=computed(()=>order.value?[...rows.value].sort((a,b)=>b[order.value]-a[order.value]):rows.value)
watch(rows,()=>{order.value='';limit.value=25})
function clear(){filter.value='';query.value='';temperature.value='';pin.value=''}
function same(){const formula=current.value.formula;clear();pin.value=formula}
const display=n=>n==null?'—':Number(n.toPrecision(5)).toString()
const title=r=>name==='steel'?'鋼 No. '+r.row:r.formula
function output(){
 const columns=Object.keys(data[0])
 save(name,columns,sorted.value.map(r=>columns.map(k=>r[k])),spec.processing)
}
const composition=computed(()=>Object.keys(data[0]).filter(k=>k.endsWith('_wt_pct')&&current.value[k]>0)
 .map(k=>k.split('_')[0]+' '+current.value[k]).join('、'))
const refLink=computed(()=>current.value?.reference?.match(/^https?:\/\/(?:dx\.)?doi\.org\/(10\..+)/)?.[1])
const ionic=computed(()=>current.value.epsilon_ionic/current.value.epsilon_static*100)
</script>
<template>
 <div class="controls">
  <label>比較する項目<select v-model="index"><option v-for="(v,i) in spec.views" :key="i" :value="i">{{v[0]}}</option></select></label>
  <label>{{name==='steel'?'合金元素・試料番号':'元素・組成式'}}<input type="search" v-model="query" @input="pin=''" :placeholder="'例　'+spec.example"></label>
  <label>{{spec.filter}}<select v-model="filter"><option value="">すべて</option><option v-for="g in groups" :key="g">{{g}}</option></select></label>
  <label v-if="name==='thermoelectric'">測定温度<select v-model="temperature"><option value="">すべて</option><option v-for="t in [300,400,700,1000]" :key="t" :value="t">{{t}} K</option></select></label>
  <button class="export push" :disabled="!rows.length" @click="output()">表示中の{{fmt(rows.length)}}件をCSVで保存</button>
  <MlLink :name="name" :rows="sorted" :disabled="!rows.length"/>
 </div>
 <div class="count">
  <span role="status">{{spec.method}}　{{fmt(rows.length)}} / {{fmt(data.length)}} 件
   <span v-if="subset.length>rows.length">（必要な値がない {{subset.length-rows.length}} 件を除外）</span>
  </span>
  <button v-if="pin" class="link" @click="pin=''">{{pin}} のみ × 解除</button>
  <a :href="'/about#'+name">データの見方・出典 →</a>
 </div>
 <template v-if="current">
  <div class="workspace property">
   <section class="chart">
    <div class="row"><h3>{{view[0]}}</h3></div>
    <div class="legend">
     <button v-for="g in groups" :key="g" :class="color(data.find(r=>group(r)===g))" :aria-pressed="g===filter" @click="filter=g===filter?'':g"><i/>{{g}}</button>
    </div>
    <div v-if="y==='epsilon_static'" class="checks"><label><input type="checkbox" v-model="logScale">縦軸を対数目盛にする</label></div>
    <Axes :x="xr" :y="yr" :xlabel="labels[x]" :ylabel="labels[y]+(logY?'（対数目盛）':'')"
       :x-ticks="x==='T_K'?[300,400,700,1000]:ticks(xr)" :y-ticks="logY?[1,3,10,30,100,300]:ticks(yr)" :log-y="logY" v-slot="{sx,sy}">
     <line v-for="([g,n],i) in rules" :key="g" :x1="sx(n)" :x2="sx(n+10)" :y1="sy(0)" :y2="sy(10)" stroke="currentColor" stroke-width="1.6" stroke-dasharray="6 5"/>
     <polyline v-if="front.length" :points="front.map(r=>sx(r[x])+','+sy(r[y])).join(' ')" stroke="currentColor" fill="none" stroke-width="1.8"/>
     <circle v-for="r in rows" :key="r.row" class="plot-point" :class="color(r)"
       :cx="sx(r[x])" :cy="sy(r[y])" :r="front.includes(r)?6.7:4.8" fill="var(--point)" fill-opacity=".74"
       @click="selected=r.row"><title>{{title(r)}}　{{display(r[x])}} / {{display(r[y])}}</title></circle>
     <circle :cx="sx(current[x])" :cy="sy(current[y])" r="9" fill="none" stroke="currentColor" stroke-width="2.3" pointer-events="none"/>
    </Axes>
    <div class="readout">{{title(current)}}　{{labels[x]}} {{display(current[x])}}　／　{{labels[y]}} {{display(current[y])}}</div>
    <p class="lab-note"><strong v-if="rules.length">{{rules.map(([g,n])=>g+' M = Nᵥ − '+n).join('、')}}。 </strong><strong v-if="front.length">パレート最適な試料は {{front.length}} 件です。 </strong>{{view[3]}}</p>
   </section>
   <aside class="detail">
    <p class="small">グラフの点か下の一覧から選択</p>
    <h3>{{title(current)}}</h3>
    <p v-if="name==='heusler'">{{group(current)}}　{{current.structure}}</p>
    <p v-if="name==='dielectric'">{{current.material_id}}　空間群番号 {{current.space_group}}</p>
    <p v-if="name==='thermoelectric'">{{current.sample}} · {{current.method}}</p>
    <dl><div v-for="key in fields" :key="key"><dt>{{labels[key]}}</dt><dd>{{display(current[key])}}</dd></div></dl>
    <template v-if="name==='dielectric'">
     <div class="stack"><span :style="{width:ionic+'%'}"/></div>
     <p class="small">電子 {{(100-ionic).toFixed(1)}}%　イオン {{ionic.toFixed(1)}}%</p>
    </template>
    <p v-if="name==='steel'" class="small">添加元素（質量%）<br>{{composition}}</p>
    <p v-if="name==='thermoelectric'" class="small"><a v-if="refLink" :href="'https://doi.org/'+refLink">原著論文 ↗</a><span v-else>{{current.reference}}</span></p>
    <button v-if="name!=='steel'&&!pin" class="link" @click="same">同じ組成のデータをすべて表示 →</button>
    <p class="small" v-if="name==='heusler'">不完全な72件は収録対象外です。</p>
   </aside>
  </div>
  <section class="listing">
   <div class="row"><h3>データ一覧</h3>
    <label>並び順<select v-model="order"><option value="">配布版の行順</option><option v-for="k in [x,y]" :key="k" :value="k">{{labels[k]}}の大きい順</option></select></label>
   </div>
   <div class="scrolltable">
    <table>
     <thead><tr><th>試料・組成</th><th>{{labels[x]}}</th><th>{{labels[y]}}</th><th>{{spec.filter}}</th><th>行番号</th></tr></thead>
     <tbody><tr v-for="r in sorted.slice(0,limit)" :key="r.row" :class="{chosen:current===r}">
      <td><button class="text-btn" @click="selected=r.row">{{title(r)}} {{r.material_id||r.structure||''}}</button></td>
      <td>{{display(r[x])}}</td><td>{{display(r[y])}}</td><td>{{group(r)}}</td><td>{{r.row}}</td>
     </tr></tbody>
    </table>
   </div>
   <button v-if="limit<rows.length" class="secondary" @click="limit+=50">さらに{{Math.min(50,rows.length-limit)}}件を表示</button>
  </section>
 </template>
 <p v-else class="empty">この条件で比較できるデータがありません。<button class="link" @click="clear">絞り込みを解除</button></p>
</template>
<style scoped>
.property{margin:24px 0}
.stack{display:flex;justify-content:flex-end;background:#277f8e;border-radius:5px;overflow:hidden;height:13px}
.stack span{background:#d46108}
.chosen{background:var(--wash)}
.count{font-size:14px;color:var(--muted)}
.lab .listing td:has(button){min-width:130px}
.lab .listing .text-btn{color:var(--accent-ink)}
.lab .property .detail p:first-child{margin-top:0}
.lab .controls input{width:165px}
.lab .controls .export{justify-content:center}
@media(max-width:639px){.lab .controls input{width:100%}.lab .controls label{max-width:100%}.lab .property svg{font-size:20px}}
</style>
