<script setup>
import MlLink from './MlLink.vue'
import {ref,computed} from 'vue'
import {save} from './research.mjs'
import {usePart,line,num} from './atlas.mjs'
import Figure from './Figure.vue'
const {data}=defineProps({data:Array})
const rate=ref(10),temp=ref(500),frame=ref(1),pair=ref(0),mode=ref(0),angle=ref(25),tilt=ref(20),slice=ref(100)
const selected=computed(()=>data.find(r=>r[1]===rate.value&&r[2]===temp.value&&r[3]===frame.value))
const compare=computed(()=>data.filter(r=>r[1]===rate.value&&r[2]===temp.value))
const {data:atoms,error,loading}=usePart(computed(()=>'glassmd-'+selected.value[0]))
const distribution=computed(()=>compare.value.map((r,i)=>line('配置 '+r[3],r[4][pair.value].map((v,k)=>[Number((k*.05+.025).toFixed(3)),v]),i?'D':'A')))
const projection=computed(()=>{
 const a=angle.value*Math.PI/180,b=tilt.value*Math.PI/180
 return atoms.value.map(r=>{
  const [x,y,z]=r.slice(2,5).map((v,i)=>v-selected.value[7][i]/2)
  const h=x*Math.sin(a)+z*Math.cos(a)
  return [x*Math.cos(a)-z*Math.sin(a),y*Math.cos(b)-h*Math.sin(b),y*Math.sin(b)+h*Math.cos(b),r]
 }).filter(r=>Math.abs(r[2])<=slice.value*.25).sort((a,b)=>a[2]-b[2])
})
function color(r){return mode.value===0?r[1]===1?'D':'A':mode.value===1?r[6]?'D':'H':'ABDF'[r[11]]}
const counts=computed(()=>{
 const m=new Map()
 for(const r of atoms.value){
  const k=mode.value===2?'群 '+(r[11]+1):'配位数 '+r[5]
  m.set(k,(m.get(k)||0)+1)
 }
 return [...m].sort((a,b)=>b[1]-a[1])
})
function gr(){save('glassmd',['source','pair','r_A','g_r'],distribution.value.flatMap((s,i)=>s.points.map(p=>[compare.value[i][0],['all','Zr-Zr','Zr-Cu','Cu-Cu'][pair.value],...p])),'periodic, shell 0.05 A')}
</script>
<template>
 <div class="controls">
  <label>冷却条件<select v-model="rate"><option v-for="n in [10,11,12,13]" :key="n" :value="n">Cooling{{n}}_1a</option></select></label>
  <label>焼鈍温度<select v-model="temp"><option v-for="n in [500,550,600,650,700]" :key="n" :value="n">{{n}} K</option></select></label>
  <label>配置番号<select v-model="frame"><option :value="1">1</option><option :value="200">200</option></select></label>
  <label>原子対<select v-model="pair"><option v-for="(n,i) in ['全体','Zr–Zr','Zr–Cu','Cu–Cu']" :value="i" :key="n">{{n}}</option></select></label>
  <button class="export push" @click="gr">動径分布をCSVで保存</button>
 </div>
 <div class="workspace">
  <section class="chart"><h3>動径分布関数</h3><Figure x="原子間距離 r（Å）" y="g(r)" :lines="distribution"/>
   <div class="readout">配置 {{frame}}　平均配位数 {{num(selected[5])}} ・ 正二十面体型 {{selected[6]}} / 2,000 原子</div>
   <p class="lab-note">同じ冷却・焼鈍条件の配置1と200を比較します。配位数は3.6 Å以内の原子数です。正二十面体型はVoronoi多面体の面が五角形12枚のみの原子を数えます。</p>
  </section>
  <aside class="detail"><h3>原子配置　Zr₄₄Cu₅₆</h3>
   <label>色分け<select v-model="mode"><option :value="0">元素（Zr 橙・Cu 青緑）</option><option :value="1">正二十面体型の中心（橙）</option><option :value="2">局所環境の4群</option></select></label>
   <p v-if="error">構造を取得できませんでした。</p><p v-else-if="loading">読み込み中…</p>
   <svg v-else viewBox="-27 -27 54 54" role="img" aria-label="原子の三次元配置の投影図">
    <circle v-for="[x,y,z,r] in projection" :key="r[0]" :cx="x" :cy="y" :r="r[1]===1?0.69:0.56" :class="'group-'+color(r)" fill="var(--point)" :opacity="mode===1&&!r[6]?.12:.76+z/120"><title>{{r[1]===1?'Zr':'Cu'}} #{{r[0]}}　配位数 {{r[5]}}　群 {{r[11]+1}}</title></circle>
   </svg>
   <label v-for="(k,i) in ['回転','傾き','断面の厚さ']" :key="k">{{k}}<input type="range" :min="i===2?1:0" :max="i===2?100:360" :value="[angle,tilt,slice][i]" @input="i===0?angle=+$event.target.value:i===1?tilt=+$event.target.value:slice=+$event.target.value"></label>
   <p class="small">投影中 {{projection.length}} 原子。CSVにはこの配置の全原子を収録します。</p>
   <button class="link" :disabled="!atoms.length" @click="save('glassmd',['source','id','type_1Zr_2Cu','x_A','y_A','z_A','CN','icosahedral','n3','n4','n5','n6','cluster'],atoms.map(r=>[selected[0],...r.slice(0,11),r[11]+1]),'wrapped to cell, periodic Voronoi, k-means')">原子座標と解析結果をCSVで保存</button>
   <MlLink :disabled="!atoms.length" :output="send=>send('glassmd',['configuration','id','type_1Zr_2Cu','x_A','y_A','z_A','CN','icosahedral','n3','n4','n5','n6','cluster'],atoms.map(r=>[selected[0],...r.slice(0,11),r[11]+1]),selected[0])"/>
  </aside>
 </div>
 <h3>{{mode===2?'局所環境の分類':'配位数分布'}}</h3>
 <div v-for="[k,v] in counts" :key="k" class="bar"><span>{{k}}</span><meter :value="v" max="2000"/>{{v}}</div>
</template>
<style scoped>
svg{width:100%;max-height:320px}
.detail input[type=range]{height:20px;width:100%;padding:0;appearance:auto;accent-color:var(--vp-c-brand-1)}
.bar{display:grid;grid-template-columns:6em 1fr 4em;align-items:center;gap:12px;font-size:14px}
meter{width:100%}
</style>
