<script setup>
import PredictionPlot from './PredictionPlot.vue'
import MlLink from './MlLink.vue'
import {ref,computed,watch} from 'vue'
import {save} from './research.mjs'
import {line,num,unique,sample,selection,usePart} from './atlas.mjs'
import Figure from './Figure.vue'
import Records from './Records.vue'
const {data}=defineProps({data:Array})
const material=ref('3C90'),wave=ref('sinusoidal'),temp=ref(''),axis=ref(1),loops=ref(false)
const waves={sinusoidal:'正弦波',triangular:'三角波',trapezoidal:'台形波'}
const block=computed(()=>data.find(r=>r[0]===material.value&&r[1]===wave.value))
const {data:all,error,loading}=usePart(computed(()=>block.value[2]))
watch(block,()=>{temp.value='';loops.value=false})
const rows=computed(()=>all.value.filter(r=>(temp.value===''||r[3]===temp.value)&&(!loops.value||r[9])&&(axis.value!==5||r[6]!=null)))
const {chosen,current:c}=selection(rows)
const pinned=ref()
function toggleReference(){
 pinned.value=pinned.value?null:{row:c.value,material:material.value,wave:waves[wave.value]}
}
const curves=computed(()=>{
 const loop=(r,color)=>line('行 '+r[0],r[9].map(([b,h])=>[h,b]),color)
 const series=[loop(c.value,'D')]
 if(pinned.value&&pinned.value.row[0]!==c.value[0])series.push(loop(pinned.value.row,'A'))
 return series
})
const fields=['元データ行','周波数（kHz）','磁束密度（mT）','温度（°C）','直流磁場（A/m）','鉄損・実測（kW/m³）','鉄損・予測（kW/m³）','正側デューティ比','負側デューティ比']
const y=computed(()=>axis.value===5?6:5)
const dots=computed(()=>sample(rows.value).map(r=>[r[axis.value],r[y.value],r,'A',r[0]]))
const pairs=computed(()=>rows.value.map(r=>[r[5],r[6]]))
const labels=computed(()=>rows.value.map(r=>'行 '+r[0]))
function loadLoops(){temp.value='';axis.value=1;loops.value=true}
function output(write=save){
 write('core',['material','wave','source_row','frequency_kHz','B_mT','T_C','Hdc_A_m','loss_kW_m3','test_prediction_kW_m3','duty_plus','duty_minus'],rows.value.map(r=>[material.value,wave.value,...r.slice(0,9)]),'quality_accepted / 5NN held-out predictions')
}
</script>
<template>
 <div class="controls">
  <label>材種<select v-model="material"><option v-for="m in unique(data.map(r=>r[0]))" :key="m">{{m}}</option></select></label>
  <label>励磁波形<select v-model="wave"><option v-for="(w,k) in waves" :key="k" :value="k">{{w}}</option></select></label>
  <label>温度<select v-model="temp"><option value="">すべて</option><option v-for="n in [25,50,70,90]" :key="n" :value="n">{{n}} °C</option></select></label>
  <label>横軸<select v-model="axis"><option v-for="k in [1,2,3,4,5]" :key="k" :value="k">{{k===5?'実測と予測を比較':fields[k]}}</option></select></label>
  <button class="export push" :disabled="!rows.length" @click="output()">{{num(rows.length)}}件をCSVで保存</button>
  <MlLink :output="output" :disabled="!rows.length"/>
 </div>
 <div class="checks"><label><input type="checkbox" v-model="loops">B–H 曲線を収録した測定のみ（この材種・波形で {{block[4]}} 件）</label></div>
 <div v-if="c" class="workspace">
  <section class="chart"><h3>{{axis===5?'未学習データでの予測精度':'体積あたりの鉄損'}}</h3>
   <PredictionPlot v-if="axis===5" :pairs="pairs" target="鉄損（kW/m³）" :labels="labels" :active="rows.indexOf(c)" @select="chosen=rows[$event]"/>
   <Figure v-else :x="fields[axis]" :y="fields[y]" :dots="dots" :active="[c[axis],c[y]]" @choose="chosen=$event"/>
   <div class="readout">選択中の行 {{c[0]}}　{{c[1]}} kHz ・ {{num(c[2])}} mT ・ {{c[3]}} °C　{{num(c[5])}} kW/m³</div>

   <p class="lab-note">点を押すと測定条件が切り替わります。予測の比較は評価用の全点を表示します。他の図は元の行順から最大1,500件を等間隔で抽出し、CSVには条件に合う全件を保存します。予測は5近傍回帰による同じ材種・波形内の推定です。</p>
  </section>
  <aside class="detail"><h3>実測 B–H 曲線</h3>
   <template v-if="c[9]">
    <Figure x="H（A/m）" y="B（mT）" :lines="curves"/>
    <button v-if="!pinned" class="link" @click="toggleReference">比較用にこの曲線を固定</button>
    <button class="link" @click="save('core',['source_row','sample_index','B_mT','H_A_m'],c[9].map((r,i)=>[c[0],4*i,...r]),'every fourth sample')">この曲線をCSVで保存</button>
   </template>
   <p v-else>選択行には波形を収録していません。<button v-if="block[4]" class="link" @click="loadLoops">曲線のある行に絞る</button><span v-else>別の励磁波形を選択してください。</span></p>
   <p v-if="pinned" class="small">固定中　{{pinned.material}} ・ {{pinned.wave}} ・ {{pinned.row[1]}} kHz ・ {{num(pinned.row[2])}} mT ・ {{pinned.row[3]}} °C。別の波形を選ぶと重ねて表示します。<button class="link" @click="toggleReference">固定を解除</button></p>
   <dl><div v-for="i in [1,2,3,4,5,6,7,8]" :key="i"><dt>{{fields[i]}}</dt><dd>{{num(c[i])}}</dd></div></dl>
   <p class="small">予測欄は評価用の行だけに値が入ります。</p>
  </aside>
 </div>
 <p v-else class="empty">{{loading?'読み込み中…':error?'取得に失敗しました。初期状態に戻して再試行してください。':'条件に合う測定がありません。波形や温度を変更してください。'}}</p>
 <Records v-if="rows.length" :rows="rows" :current="c" :cols="fields.map((v,i)=>[i,v])" @choose="chosen=$event"/>
</template>
