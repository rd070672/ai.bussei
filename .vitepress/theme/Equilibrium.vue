<script setup>
import {ref,computed,shallowRef,watch} from 'vue'
import Axes from './Axes.vue'
import {save} from './research.mjs'
import {gridSystems as builtins} from './phase-tools.mjs'
const request=new URLSearchParams(globalThis.location?.search).get('system')
const own=shallowRef(null),view=ref('map')
const system=ref(builtins.includes(request)?request:'Al-Zn'),db=shallowRef(null),t=ref(600),x=ref(50),error=ref(''),file=ref()
let token=0
function useGrid(d){
 if(!Array.isArray(d.elements)||d.elements.length!==2||!d.elements.every(e=>/^[A-Z][a-z]?$/.test(e))||
    !Array.isArray(d.points)||!d.points.length||d.points.length>50000||d.pressure!==101325||
    !d.points.every(([k,i,g,p])=>Number.isFinite(k)&&k>0&&Number.isInteger(i)&&i>0&&i<100&&Number.isFinite(g)&&
     p.length&&p.every(([name,n,y])=>typeof name==='string'&&Number.isFinite(n)&&n>0&&y>=0&&y<=1&&Number.isFinite(y))&&
     Math.abs(p.reduce((s,r)=>s+r[1],0)-1)<1e-5&&Math.abs(p.reduce((s,r)=>s+r[1]*r[2],0)-i/100)<1e-5))throw Error()
 db.value=d
 if(!temps.value.includes(t.value))t.value=temps.value[0]
}
watch(system,async id=>{
 const seq=++token
 if(id==='custom'){useGrid(own.value);return}
 error.value='';db.value=null
 if(file.value)file.value.value=''
 try{
  const res=await fetch('/thermo/eq-'+id+'.json')
  if(!res.ok)throw Error()
  const data=await res.json()
  if(seq===token)useGrid(data)
 }catch{if(seq===token)error.value='データを取得できませんでした。'}
},{immediate:true})
async function upload(event){
 const f=event.target.files[0]
 if(!f)return
 const seq=++token
 error.value=''
 try{
  if(f.size>10e6)throw Error()
  const d=JSON.parse(await f.text())
  if(seq===token){useGrid(d);own.value=d;system.value='custom'}
 }catch{error.value='計算結果の形式、相分率、質量収支を確認してください。上限は10 MBです。'}
}
const temps=computed(()=>[...new Set(db.value.points.map(p=>p[0]))].sort((a,b)=>a-b))
const map=computed(()=>{
 const lines=new Map()

 for(const [k,i,,phases] of db.value.points){
  const label=phases.map(r=>r[0]).sort().join(' + ')
  if(!lines.has(label))lines.set(label,[])
  lines.get(label).push([i,k])
 }
 return [...lines]
})
const colors=['#467bbf','#de711b','#2e9a77','#be5d99','#8670c4','#829634','#ae4943','#439ab1','#b48b47','#888']
const extent=computed(()=>[temps.value[0],temps.value.at(-1)])
function selectPoint(event){
 const rect=event.currentTarget.getBoundingClientRect()
 const i=Math.round(100*(event.clientX-rect.left)/rect.width)
 const [lo,hi]=extent.value
 const k=hi-(hi-lo)*(event.clientY-rect.top)/rect.height
 x.value=Math.max(1,Math.min(i,99))
 t.value=temps.value.reduce((a,b)=>Math.abs(a-k)<Math.abs(b-k)?a:b)
}
const slice=computed(()=>db.value.points.filter(p=>p[0]===t.value))
const state=computed(()=>slice.value.find(p=>p[1]===x.value))
const range=computed(()=>{
 const vals=slice.value.map(p=>p[2]/1000)
 return [Math.floor(Math.min(...vals)-.1),Math.ceil(Math.max(...vals)+.1)]
})
function download(){
 const d=db.value
 save('equilibrium',['tdb','sha256','source','engine','A','B','P_Pa','T_K','x_B','GM_J_mol','phase','fraction','phase_x_B'],
  slice.value.flatMap(([k,i,g,p])=>p.map(r=>[d.tdb,d.sha256,d.source,d.engine,...d.elements,d.pressure,k,i/100,g,...r])))
}
</script>
<template>
 <div class="controls">
  <label>収録系<select v-model="system"><option v-for="id in builtins" :key="id">{{id}}</option><option v-if="own" value="custom">手元の計算結果</option></select></label>
  <template v-if="db">
   <label>温度（K）<select v-model="t"><option v-for="k in temps" :key="k" :value="k">{{k}}</option></select></label>
   <label>{{db.elements[1]}}（mol%）<input type="number" min="1" max="99" v-model.number="x"></label>
   <button class="link" @click="download">この温度の相分率をCSVで保存</button>
  </template>
 </div>
 <p v-if="error" role="alert">{{error}}</p>
 <template v-if="db">
 <p>{{db.elements.join('–')}}　{{db.tdb}}　{{db.engine}}　101,325 Pa</p>
 <div class="workspace">
  <section class="chart">
   <div class="view-options">
    <button :aria-pressed="view==='map'" @click="view='map'">温度–組成図</button>
    <button :aria-pressed="view==='curve'" @click="view='curve'">Gibbsエネルギー</button>
   </div>
   <template v-if="view==='map'&&temps.length>1">
    <Axes :x="[0,100]" :y="extent" :xlabel="db.elements[1]+' のモル分率（%）'" ylabel="温度（K）" v-slot="{sx,sy}">
     <path v-for="([label,points],i) in map" :key="label" :stroke="colors[i%colors.length]" stroke-width="5" stroke-linecap="round" :d="points.map(([j,k])=>'M'+sx(j).toFixed(1)+' '+sy(k).toFixed(1)+'h.01').join('')"/>
     <circle v-if="x>=1&&x<=99" :cx="sx(x)" :cy="sy(t)" r="7" stroke-width="3" stroke="currentColor" fill="var(--vp-c-bg)"/>
     <rect x="80" y="45" width="574" height="345" fill="transparent" style="cursor:crosshair" @click="selectPoint"/>
    </Axes>
    <div class="legend"><span v-for="([label],i) in map" :key="label"><i :style="{background:colors[i%colors.length]}"/>{{label}}</span></div>
    <p class="small">点は計算した組成と温度です。図を押すと近くの計算条件を選択できます。相境界は補間していません。</p>
   </template>
   <template v-else>
   <h3>{{t}} K の平衡Gibbsエネルギー</h3>
   <Axes :x="[0,100]" :y="range" :xlabel="db.elements[1]+' のモル分率（%）'" ylabel="G（kJ/mol）" v-slot="{sx,sy}">
    <line v-if="state" :x1="sx(x)" :x2="sx(x)" y1="45" y2="390" stroke="currentColor" stroke-dasharray="4 4"/>
    <circle v-for="p in slice" :key="p[1]" :cx="sx(p[1])" :cy="sy(p[2]/1000)" :r="x===p[1]?6:3" class="plot-point" :class="p[3].length===1?'group-B':'group-D'" fill="var(--point)" @click="x=p[1]"><title>{{p[1]}} mol%　{{p[3].map(r=>r[0]).join(' + ')}}</title></circle>
   </Axes>
   <div class="legend"><span class="group-B"><i/>単相</span><span class="group-D"><i/>複数相</span>点を選ぶと相分率を表示します。</div>
   </template>
  </section>
  <aside class="detail">
   <h3>{{db.elements[1]}} {{x}} mol% の平衡相</h3>
   <template v-if="state">
    <p>G = {{(state[2]/1000).toFixed(4)}} kJ/mol</p>
    <p v-for="([name,n,y],i) in state[3]" :key="i"><b>{{name}}</b>　{{(n*100).toFixed(3)}} %<br>{{db.elements[1]}} 濃度　{{(y*100).toFixed(3)}} mol%</p>
   </template>
   <p v-else>計算値がありません。1〜99 mol% の整数を選んでください。欠測点は補間していません。</p>
   <p>{{db.source}}</p>
   <a class="link" :href="'/phase?system='+db.elements.join('-')">同じ系の状態図を確認 →</a>
  </aside>
 </div>
 </template>
 <details><summary>別のTDBを使う</summary>
  <p>手元で下記のスクリプトを実行し、出力したJSONを選んでください。ファイルは端末内で処理します。</p>
  <input type="file" ref="file" accept=".json" @change="upload">
 </details>
</template>

<style scoped>
.view-options{display:flex;gap:20px;margin:18px 0}
.view-options button{padding-bottom:6px;font-weight:600;border-bottom:2px solid transparent}
.view-options button[aria-pressed=true]{color:var(--vp-c-brand-1);border-color:currentColor}
.legend span{font-size:12px}
</style>
