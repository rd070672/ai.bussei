<script setup>
import SourceZip from './SourceZip.vue'
import {computed,ref} from 'vue'
import {save} from './research.mjs'
const props=defineProps({table:Object})
const emit=defineEmits(['filter'])
const all=props.table.spectra
const colors={Ti:'#0b989a',S:'#de7619',Fe:'#657fe9'}
const elements=ref(Object.keys(colors)),relative=ref(true),normalized=ref(false),choice=ref(-1)
const ids=computed(()=>all.map((_,i)=>i).filter(i=>elements.value.includes(all[i][0])))
const plot=computed(()=>{
 const curves=ids.value.map(i=>{
  const [el,id,,x,y]=all[i],ref=props.table.original?.[i]?.[3]??props.table.rows[i][3]
  const gain=normalized.value?Math.max(...y):1
  return {el,id,i,x:x.map(v=>v-(relative.value?ref:0)),y:y.map(v=>v/gain)}
 })
 const xs=curves.flatMap(c=>c.x),ys=curves.flatMap(c=>c.y)
 const lo=Math.min(...xs),hi=Math.max(...xs),min=Math.min(0,...ys),max=Math.max(...ys)
 return {lo,hi,min,max,curves:curves.map(c=>({...c,line:c.x.map((v,j)=>[60+610*(v-lo)/(hi-lo),241-218*(c.y[j]-min)/(max-min)].join(',')).join(' ')})).sort((a,b)=>+(a.i===choice.value)-+(b.i===choice.value))}
})
function csv(send=save){
 send('xafs',['element','scan','file','energy_eV','intensity'],ids.value.flatMap(i=>{
  const [el,id,,x,y,file]=all[i]
  return x.map((v,j)=>[el,id,file,v,y[j]])
 }),'Original tabulated spectra, selected elements')
}
</script>
<template>
 <section class="spectra">
  <h3>実測XAFSスペクトル　K端XANES</h3>
  <p>元素を選ぶと曲線が重なります。特定の試料を選んで強調できます。</p>
  <div class="options">
   <label v-for="(color,el) in colors" :key="el"><input type="checkbox" v-model="elements" :value="el" @change="choice=-1"><b :style="{borderColor:color}">{{el}}　{{all.filter(r=>r[0]===el).length}}件</b></label>
   <label><input type="checkbox" v-model="relative"> 相対エネルギー</label>
   <label><input type="checkbox" v-model="normalized"> ピークを1に揃える</label>
  </div>
  <template v-if="ids.length">
   <select v-model="choice" aria-label="強調する試料"><option :value="-1">全試料を表示</option><option v-for="i in ids" :key="i" :value="i">{{all[i][1]}}</option></select>
   <svg viewBox="0 0 705 295" aria-label="実測XANESスペクトルの重ね描き">
    <g v-for="i in [0,1,2,3,4]" :key="i" fill="currentColor" text-anchor="middle" font-size="19">
     <path :d="'M60 '+(241-218*i/4)+'h610'" stroke="currentColor" opacity=".15"/>
     <text x="27" :y="246-218*i/4">{{(plot.min+(plot.max-plot.min)*i/4).toFixed(2)}}</text>
     <text :x="60+610*i/4" y="264">{{+(plot.lo+(plot.hi-plot.lo)*i/4).toFixed(2)}}</text>
    </g>
    <text fill="currentColor" x="360" y="290" text-anchor="middle" font-size="19">{{relative?'基準からのエネルギー差':'光子エネルギー'}} (eV)</text>
    <polyline v-for="c in plot.curves" :key="c.i" :points="c.line" :stroke="colors[c.el]" fill="none" :opacity="choice===c.i?1:choice===-1 ? .32 : .08" :stroke-width="choice===c.i?3:1.6" @click="choice=c.i"><title>{{c.id}}</title></polyline>
   </svg>
   <p>縦軸は{{normalized?'ピークで割った強度':'収録された吸収強度'}}。比較用の基準は Ti 4966、S 2472、Fe 7112 eV です。元素間の化学シフトを直接表す図ではありません。</p>
   <div class="options"><button class="link" @click="emit('filter',ids)">選んだ元素で次元削減（{{ids.length}}件）</button><button class="link" @click="csv()">元の測定点をCSVで保存</button><SourceZip :output="csv" :disabled="!ids.length"/></div>
   <p>表示倍率は解析に影響しません。下の解析対象は現在 {{table.rows.length}} 件です。</p>
  </template>
  <p v-else>元素を一つ以上選んでください。</p>
  <details><summary>出典とデータの処理</summary>
   <p>[1] Z. Lin, <a href="https://doi.org/10.5281/zenodo.17356346">Experimental XANES Dataset for CGXAS Model</a>, Zenodo (2025). <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>。CSVを変換して収録し、解析時に相対エネルギー軸へ補間しています。</p>
   <p>[2] Z. Lin et al., <a href="https://doi.org/10.1016/j.newton.2026.100678">Experimentally calibrated universal XANES prediction via crystal graph neural network and transfer learning</a>, Newton 2, 100678 (2026).</p>
  </details>
 </section>
</template>
<style scoped>
.spectra{padding:18px 0;border-block:1px solid var(--vp-c-divider);font-size:14px;line-height:1.7}
h3{font-weight:700;font-size:18px}p{margin-block:10px}.options{display:flex;align-items:center;gap:12px 20px;flex-wrap:wrap}
.options label{display:flex;align-items:center;gap:6px;flex-direction:row}b{border-bottom:3px solid}input[type=checkbox]{width:auto;min-height:0}
svg{width:100%;max-height:375px}select{margin:12px 0;max-width:100%}polyline,summary{cursor:pointer}a,.link{color:var(--vp-c-brand-1);font-weight:600}
</style>
