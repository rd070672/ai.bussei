<script setup>
import {computed,ref} from 'vue'
import {exportCsv} from './supercon.mjs'
import {families,initial,selectRows,series,recordURL,exportRows,cellValue} from './structure-families.mjs'

const props=defineProps({name:String,data:Array})
const family=families[props.name]
const {sites,types,properties}=family
const options=Object.fromEntries(sites.map(k=>[k,[...new Set(props.data.map(d=>d[k]))].sort()]))
const columns={formula:'化学式',kind:'積層型',...Object.fromEntries(sites.map(s=>[s,s])),
 ...properties,elastic:'弾性率の確認結果',jid:'JARVIS ID',original:'原表記',sg:'空間群番号',nat:'セル原子数'}
const f=ref(initial(family))
const rows=computed(()=>selectRows(props.data,f.value))
const compositions=computed(()=>new Set(rows.value.map(r=>r.formula)).size)
const stats=computed(()=>series(rows.value,f.value.x,f.value.y))
const groups=computed(()=>types.map(kind=>({kind,...series(stats.value.points.filter(p=>p.kind===kind),f.value.x,f.value.y)})).filter(g=>g.points.length))
const current=computed(()=>rows.value.find(r=>r.jid===f.value.selected)||stats.value.points[0]||rows.value[0])
const color=kind=>['var(--accent)','#168b88','#8971d9'][types.indexOf(kind)]
const fmt=v=>v==null?'—':typeof v==='number'?Number(v.toPrecision(6)):v
function order(k){
 f.value.asc=f.value.sort!==k||!f.value.asc
 f.value.sort=k
}
function scale(k,low,high){
 const values=stats.value.points.map(p=>p[f.value[k]])
 const min=Math.min(...values),max=Math.max(...values),span=max-min
 return {
  pos:p=>low+(high-low)*(span?(p[f.value[k]]-min)/span:0.5),
  ticks:(span?[0,.25,.5,.75,1]:[.5]).map(t=>({at:low+(high-low)*t,value:Number((min+span*t).toPrecision(5))}))
 }
}
const X=computed(()=>scale('x',83,551)),Y=computed(()=>scale('y',286,22))
</script>

<template>
 <div class="family">
  <div class="controls facets">
   <label>化学式・JARVIS ID<input type="search" v-model="f.q" :placeholder="'例　'+family.example"></label>
   <label>積層型<select v-model="f.kind"><option value="">すべて</option><option v-for="type in types" :key="type">{{type}}</option></select></label>
   <label v-for="s in sites" :key="s">{{s}} サイト
    <select v-model="f.sites[s]"><option :value="undefined">すべて</option><option v-for="el in options[s]" :key="el">{{el}}</option></select>
   </label>
   <button class="secondary" @click="f=initial(family)">条件をリセット</button>
  </div>
  <div class="row">
   <strong role="status">{{compositions}} 組成・{{rows.length}} 件 / 全 {{data.length}} 件</strong>
   <button class="export" :disabled="!rows.length" @click="exportCsv(name,exportRows(rows,columns))">絞り込み結果をCSVで保存</button>
  </div>
  <div class="grid-two">
   <section>
    <div class="controls ranges">
     <template v-for="[axis,label] in [['x','横軸'],['y','縦軸']]" :key="axis">
      <label>{{label}}
       <select v-model="f[axis]" @change="f[axis+'Min']=f[axis+'Max']=''">
        <option v-for="(title,k) in properties" :key="k" :value="k">{{title}}</option>
       </select>
      </label>
      <label v-for="[key,title] in [['Min','下限'],['Max','上限']]" :key="key">{{title}}
       <input type="number" step="any" :aria-label="label+title" v-model.number="f[axis+key]" placeholder="指定なし">
      </label>
     </template>
    </div>
    <p v-if="!rows.length" role="alert">該当する計算がありません。サイトの選択や数値範囲を確認してください。</p>
    <p v-else-if="!stats.points.length" role="status">両軸の値がそろう計算がありません。比較する物性を変更してください。</p>
    <template v-else>
     <svg viewBox="0 0 610 334" :aria-label="properties[f.x]+' と '+properties[f.y]+' の散布図'">
      <g v-for="t in Y.ticks" :key="t.at">
       <path :d="'M75 '+t.at+'H559'" stroke="currentColor" opacity=".18"/>
       <text x="68" :y="t.at+6" text-anchor="end">{{t.value}}</text>
      </g>
      <g v-for="t in X.ticks" :key="t.at">
       <path :d="'M'+t.at+' 14V294'" stroke="currentColor" opacity=".12"/>
       <text :x="t.at" y="320" text-anchor="middle">{{t.value}}</text>
      </g>
      <circle v-for="p in stats.points" :key="p.jid" :cx="X.pos(p)" :cy="Y.pos(p)" r="6" :fill="color(p.kind)" opacity=".76" @click="f.selected=p.jid">
       <title>{{p.formula}}（{{p.kind}}）{{p.jid}}　{{fmt(p[f.x])}}, {{fmt(p[f.y])}}</title>
      </circle>
      <circle v-if="stats.points.includes(current)" :cx="X.pos(current)" :cy="Y.pos(current)" r="9" fill="none" stroke="currentColor" stroke-width="2" pointer-events="none"/>
     </svg>
     <p class="small">両軸に値がある {{stats.points.length}} 件を表示　Pearson の相関係数 r = {{stats.r==null?'—':stats.r.toFixed(3)}}</p>
     <table class="means">
      <thead><tr><th>積層型</th><th>件数</th><th>横軸の平均</th><th>縦軸の平均</th></tr></thead>
      <tbody><tr v-for="g in groups" :key="g.kind"><td><span :style="{color:color(g.kind)}">●</span> {{g.kind}}</td><td>{{g.points.length}}</td><td>{{fmt(g.mx)}}</td><td>{{fmt(g.my)}}</td></tr></tbody>
     </table>
    </template>
   </section>
   <section v-if="current" class="panel">
    <h2>{{current.formula}}　{{current.kind}}</h2>
    <p><a class="link" :href="recordURL(current.jid)" target="_blank" rel="noopener">{{current.jid}} ↗</a>　{{current.sg===166?'R−3m (166)':'P6₃/mmc (194)'}}</p>
    <p class="small">散布図の点か表の化学式を選ぶと、ここに計算値が表示されます。</p>
    <dl>
     <template v-for="(label,k) in properties" :key="k">
      <dt>{{label}}</dt><dd>{{fmt(current[k])}}</dd>
     </template>
    </dl>
    <p class="small">弾性率　{{cellValue(current,'elastic')}}　<a class="link" href="#elastic">判定基準</a></p>
    <p class="small">原表記 {{current.original}}　計算セル {{current.nat}} 原子　— 欠測・除外</p>
   </section>
  </div>
  <div v-if="rows.length" class="tabular" tabindex="0" aria-label="計算結果の一覧">
   <table>
    <thead><tr><th v-for="(title,k) in columns" :key="k" :aria-sort="f.sort===k?(f.asc?'ascending':'descending'):'none'">
     <button @click="order(k)">{{title}}{{f.sort===k?(f.asc?' ↑':' ↓'):''}}</button>
    </th></tr></thead>
    <tbody><tr v-for="p in rows" :key="p.jid" :class="{marked:current===p}">
     <td v-for="(_,k) in columns" :key="k">
      <button class="link" v-if="k==='formula'" :aria-pressed="p===current" @click="f.selected=p.jid">{{p.formula}}</button>
      <a v-else-if="k==='jid'" class="link" :href="recordURL(p.jid)" target="_blank" rel="noopener">{{p.jid}} ↗</a>
      <template v-else>{{fmt(cellValue(p,k))}}</template>
     </td>
    </tr></tbody>
   </table>
  </div>
 </div>
</template>

<style scoped>
.family .facets label{flex:1 1 105px}
.family .facets label:first-child{flex:2 1 180px}
.family .ranges{display:grid;grid-template-columns:minmax(0,2.6fr) repeat(2,minmax(0,1fr));gap:10px}
.family .controls :is(input,select){width:100%;max-width:100%;margin-top:4px;padding-inline:8px}
.family .ranges input{font-size:14px}
.family svg text{font-size:17px}
circle{cursor:pointer}
.means{font-size:14px;width:100%;text-align:right}
.means :is(th,td){padding:5px 0;border-bottom:1px solid var(--line)}
.means :is(th,td):first-child{text-align:left}
dl{display:grid;grid-template-columns:1fr auto;font-size:15px;line-height:1.6}
dt,dd{padding:5px 0;border-bottom:1px solid var(--line)}
dd{text-align:right;font-variant-numeric:tabular-nums;margin:0}
.family .tabular tr.marked td:first-child{box-shadow:inset 3px 0 var(--accent)}
@media(max-width:1050px){
 .family .ranges{grid-template-columns:1fr 1fr}
 .ranges label:has(select){grid-column:1/-1}
}
@media(max-width:600px){
 .family .facets{display:grid;grid-template-columns:1fr 1fr}
 .family .facets label:first-child{grid-column:1/-1}
 .family .facets button:last-child:nth-child(even){grid-column:1/-1}
 .family .controls :is(input,select){font-size:16px}
 .means,dl{font-size:13px}
}
</style>
