<script setup>
import PredictionPlot from './PredictionPlot.vue'
const selectedCV=ref(0)
import SourceZip from './SourceZip.vue'
import {watch,ref,computed,reactive,shallowRef} from 'vue'
import {corr} from './property-math.mjs'
import {finite,fields,readSeries,correction,lambda,electronic,predict,validate} from './magnetostriction.mjs'
import {save} from './research.mjs'
import PropertyChart from './PropertyChart.vue'
const props=defineProps({axis:Number,table:Object})
const a=computed(()=>props.axis===100)
const b=computed(()=>a.value?'B₁':'B₂'),l=computed(()=>a.value?'λ₁₀₀':'λ₁₁₁')
const data=reactive({
 100:{formula:'Fe70Co30',s:100,volume:12,xi:60,orb:0.03,sf:'',up:-2,down:0,slope:''},
 111:{formula:'Fe70Co30',s:120,volume:12,xi:60,orb:-0.04,sf:'',up:-2,down:0,slope:''}
})
const r=computed(()=>data[props.axis])
const e=computed(()=>electronic(r.value))
const fmt=v=>finite(v)?Number(v.toFixed(3)):'—'
const pair=reactive({pct:0.5,minus:'',plus:''})
watch(()=>props.axis,()=>Object.assign(pair,{pct:0.5,minus:'',plus:''}))
const delta=computed(()=>[pair.pct,pair.minus,pair.plus].every(finite)&&pair.pct>0?(pair.plus-pair.minus)/(0.02*pair.pct):null)
const csv=shallowRef([]),err=ref(''),plot=ref('bruno')
const series=computed(()=>csv.value.filter(o=>o.axis===props.axis))
const train=computed(()=>series.value.filter(o=>finite(o.y)))
const val=computed(()=>validate(train.value,1))
const target=computed(()=>correction(r.value,props.table))
const fit=computed(()=>predict(train.value,target.value,1))
const baseline=computed(()=>train.value.reduce((s,o)=>s+Math.abs(o.y),0)/train.value.length)
const corrected=computed(()=>fit.value&&e.value?e.value.bruno+fit.value.value:null)
const modes={bruno:'Bruno 近似 (MPa)',orb:'dΔmL/dq (μB/atom)',delta:'3d 重心差 (eV)',cv:'組成別の交差検証 (MPa)'}
watch(val,v=>{if(!v&&plot.value==='cv')plot.value='bruno'})
const x=computed(()=>plot.value==='cv'?val.value?.y??[]:train.value.map(o=>plot.value==='bruno'?o.base:o[plot.value]))
const y=computed(()=>train.value.map(o=>o.row.b))
const pearson=computed(()=>x.value.length>=3?corr(x.value,y.value):null)
const out=computed(()=>{
 if(!e.value)return []
 const z=e.value
 const rows=[['Bruno 近似',z.bruno]]
 if(z.flip!==null)rows.push(['Bruno ＋ スピン反転',z.base])
 if(z.total!==null)rows.push(['全異方性エネルギーの傾き',z.total])
 if(finite(corrected.value))rows.push(['Bruno ＋ 機械学習補正',corrected.value])
 return rows
})
async function upload(event){
 const file=event.target.files?.[0]
 if(!file)return
 err.value=''
 try{
  if(file.size>250000)throw Error('250 kB 以下の CSV を指定してください。')
  csv.value=readSeries(await file.text(),props.table)
  plot.value='bruno'
 }catch(error){err.value=error.message}
}
function use(o){
 Object.assign(r.value,o.row,{sf:o.row.sf??'',slope:''})
}
function template(send=save){
 send('orbital-template',fields,[
  ['Fe70Co30',100,100,12,60,0.03,null,-2,0,null],
  ['Fe70Co30',111,120,12,60,-0.04,null,-2,0,null]
 ])
}
function exportResults(send=save){
 send('orbital', [...fields,'Bruno_MPa','Bruno_plus_flip_MPa','Bruno_plus_ML_MPa','lambda_Bruno_ppm','lambda_Bruno_plus_flip_ppm','lambda_Bruno_plus_ML_ppm'],
 series.value.map(o=>{
  const f=o.row,z=electronic(f),fit=predict(train.value,o,1)
  const values=[o.base,z.flip===null?null:z.base,fit?o.base+fit.value:null]
  return [f.formula,o.axis,f.s,f.volume,f.xi,f.orb,f.sf,f.up,f.down,f.b,...values,...values.map(v=>lambda(o.axis,v,f.s))]
 }))
}
</script>
<template>
<section class="orbit">
 <h2>軌道磁気モーメントのひずみ応答</h2>
 <p>{{a?'q = εzz、磁化方向 [001] と [100]':'q = γxy = 2εxy、磁化方向 [110] と [1−10]'}}の差を A − B の順で取ります。他のひずみ成分はゼロです。体積一定の正方変形や三方変形では、経路に応じて係数を換算してください。</p>
 <p class="lab-note">初期入力は計算の手順を示す仮定値です。Fe–Co 合金の実測値や第一原理計算の結果ではありません。</p>
 <div class="ms-grid">
  <section>
   <div class="ms-fields">
    <label>組成式<input v-model="r.formula" maxlength="96" aria-label="電子状態の組成式"></label>
    <label>{{a?'C₁₁ − C₁₂':'C₄₄'}}（GPa）<input v-model.number="r.s" type="number" min="0" step="any"></label>
    <label>原子体積 V（Å³/atom）<input type="number" v-model.number="r.volume" min="0" step="any"></label>
    <label>SOC 定数 ξ（meV）<input type="number" v-model.number="r.xi" min="0" step="any"></label>
    <label>軌道異方性 dΔmL/dq（μB/atom）<input v-model.number="r.orb" type="number" step="any" aria-label="軌道異方性の傾き"></label>
    <label>スピン反転 dΔEflip/dq（meV/atom）<input type="number" v-model.number="r.sf" step="any" placeholder="任意" aria-label="スピン反転項"></label>
    <label>3d ↑ 重心（eV）<input type="number" step="any" v-model.number="r.up"></label>
    <label>3d ↓ 重心（eV）<input type="number" step="any" v-model.number="r.down"></label>
    <label>全 dΔE/dq（meV/atom）<input type="number" v-model.number="r.slope" step="any" placeholder="任意"></label>
   </div>
   <details>
    <summary>±ひずみで計算した ΔmL から傾きを求める</summary>
    <p>ΔmL は同一ひずみにおける 2 方向の軌道磁気モーメントの差です。dΔmL/dq ≈ [ΔmL(+h) − ΔmL(−h)] / (2h) として、小さなひずみで中心差分を取り、幅を変えて収束を確認します。</p>
    <div class="ms-fields">
     <label>片側のひずみ幅 h（%）<input type="number" step="any" min="0" v-model.number="pair.pct"></label>
     <label>ΔmL(−h)（μB/atom）<input type="number" step="any" v-model.number="pair.minus"></label>
     <label>ΔmL(+h)（μB/atom）<input type="number" step="any" v-model.number="pair.plus"></label>
     <button class="secondary" :disabled="!finite(delta)" @click="r.orb=delta">傾き {{fmt(delta)}} を反映</button>
    </div>
   </details>
  </section>
  <section>
   <template v-if="e&&finite(r.s)&&r.s>0">
    <div class="ms-result" aria-live="polite">
     <b>Bruno 近似による {{l}}</b>
     <strong>{{fmt(lambda(axis,e.bruno,r.s))}} <small>ppm</small></strong>
     <span>{{b}} = {{fmt(e.bruno)}} MPa　3d 重心差（↓ − ↑） {{fmt(e.delta)}} eV</span>
    </div>
    <div class="scrolltable">
     <table><thead><tr><th>推定経路</th><th>{{b}}（MPa）</th><th>{{l}}（ppm）</th></tr></thead>
      <tbody><tr v-for="[name,v] in out" :key="name"><td>{{name}}</td><td>{{fmt(v)}}</td><td>{{fmt(lambda(axis,v,r.s))}}</td></tr></tbody>
     </table>
    </div>
    <p v-if="finite(e.total)" class="ms-stats">全エネルギーから Bruno 項を引いた残差　{{fmt(e.total-e.bruno)}} MPa</p>
    <p v-if="fit" class="lab-note">補正の学習 {{fit.n}} 組成。同一組成は除外。{{fit.outside?'電子状態の近い学習例が少なく外挿の可能性があります。':''}}</p>
    <p v-if="csv.length&&!target" class="ms-warn">補正学習には組成式、3d ↑ と ↓ の重心が必要です。</p>
   </template>
   <p v-else class="ms-warn">正の体積・SOC 定数・弾性定数と軌道異方性の傾きを入力してください。</p>
   <h3>どの寄与を比較するか</h3>
   <p class="lab-note">{{b}} = (1/V) dΔE/dq。Bruno 近似では ΔE ≈ −ξΔmL/4 とします。ΔmL は μB 単位の数値で、1 meV/Å³ = 160.218 MPa です。合金に単一の有効 ξ を使う近似で、サイトごとの SOC の差は扱いません。<a href="#ms-bruno">[理論 1]</a></p>
   <p class="lab-note">交換分裂の目安である 3d 重心差だけでは、スピン反転遷移の行列要素や占有状態は決まりません。反転項には分解した異方性エネルギーのひずみ微分を入力します。全エネルギーとの差や低い相関だけから機構を断定することはできません。<a href="#ms-miura">[理論 2]</a></p>
  </section>
 </div>
 <h2>電子状態の計算結果で補正モデルを学習</h2>
 <p>同じ計算条件の系列を読み込むと、方位ごとに参照 {{b}} と Bruno 項の差を学習します。データはブラウザ内で処理し、外部へ送信しません。</p>
 <div class="ms-line">
  <button class="secondary" @click="template()">入力例 CSV ↓</button><SourceZip :output="template"/>
  <label>電子状態 CSV<input type="file" accept=".csv,text/csv" @change="upload"></label>
  <button v-if="series.length" class="export" @click="exportResults()">推定結果 CSV ↓</button><SourceZip v-if="series.length" :output="exportResults"/>
 </div>
 <p v-if="err" role="alert" class="ms-warn">{{err}} 前のデータは変更していません。</p>
 <p class="lab-note">入力例の 2 行は操作確認用です。実データに置き換えてください。direction は 100 または 111、stiffness_GPa は順に C₁₁ − C₁₂ または C₄₄。傾きは無次元の単位ひずみあたりで、3d 重心には同一の基準エネルギーと積分範囲を使います。dDeltaEflip_dq_meV と B_ref_MPa は空欄可。1 組成・1 方位に 1 行、最大 160 行です。</p>
 <p class="lab-note">参照 B のある別の 3 組成以上で補正します。説明変数は 3d 重心差、弾性定数、体積、ξ、軌道異方性の傾き、Bruno 項です。ガウスカーネルリッジ回帰（幅 1、正則化 0.05）を用い、スピン反転項は二重加算を防ぐため別に比較します。</p>
 <template v-if="csv.length">
  <p class="ms-stats">全 {{csv.length}} 行　{{axis}} 方向 {{series.length}} 行　参照 {{b}} あり {{train.length}} 組成</p>
  <p v-if="!val" class="lab-note">同じ方位の参照 B が 4 組成以上あると、組成ごとの交差検証を表示します。</p>
  <div class="ms-grid">
   <section v-if="train.length>=2">
    <label>参照 {{b}} と比較する量<select v-model="plot"><option v-for="(text,k) in modes" :key="k" :value="k" :disabled="k==='cv'&&!val">{{text}}</option></select></label>
    <p class="ms-stats">Pearson r　{{fmt(pearson)}}　<span v-if="val">Bruno 単独の MAE　{{fmt(baseline)}} MPa　補正後の交差検証 MAE　{{fmt(val.mae)}} MPa　R²　{{fmt(val.r2)}}</span></p>
    <p class="ms-warn" v-if="val&&val.mae>=baseline">この系列では機械学習による MAE の改善は見られません。</p>
    <PredictionPlot v-if="plot==='cv'&&val" :pairs="val.reference.map((v,i)=>[v,val.y[i]])" :target="b+' (MPa)'" :labels="train.map(o=>o.formula)" :active="Math.min(selectedCV,train.length-1)" @select="selectedCV=$event"/>
    <PropertyChart :diagonal="plot==='bruno'" v-else-if="x.length" :x="x" :y="y" :groups="train.map(()=>b)" :xlabel="modes[plot]" :ylabel="'参照 '+b+' (MPa)'" v-slot="{index:i}">
     {{train[i]?.formula}}　横軸 {{fmt(x[i])}}　参照 {{b}} {{fmt(y[i])}} MPa
    </PropertyChart>
   </section>
   <section v-if="series.length">
    <p class="lab-note">組成式を選ぶと入力欄に反映します。参照 B が空欄の行も推定結果 CSV に含めます。</p>
    <div class="scrolltable"><table><thead><tr><th>組成式</th><th>Bruno 項（MPa）</th><th>参照（MPa）</th></tr></thead>
     <tbody><tr v-for="o in series" :key="o.key"><td><button class="secondary" @click="use(o)">{{o.formula}}</button></td><td>{{fmt(o.base)}}</td><td>{{fmt(o.row.b)}}</td></tr></tbody>
    </table></div>
   </section>
  </div>
 </template>
</section>
</template>
<style scoped>
.orbit .ms-result{margin:0 0 12px}
.orbit h3{font-size:18px;margin-top:20px}
.orbit .scrolltable td:first-child{min-width:0;white-space:normal}
.orbit input[type=file]{height:auto;padding:6px}
.orbit .ms-stats{margin-top:13px}
.orbit .ms-fields{margin-top:10px}
</style>
