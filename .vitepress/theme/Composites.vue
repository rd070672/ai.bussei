<script setup>
import PredictionPlot from './PredictionPlot.vue'
import MlLink from './MlLink.vue'
import {computed,ref} from 'vue'
import {average,predict,save,unique} from './research.mjs'
import Axes from './Axes.vue'
const {data}=defineProps({data:Array})
const all=predict(data)
const atmos={Air:'大気中',Nitrogen:'窒素中','No annealing':'熱処理なし'}
const colors={Air:'B',Nitrogen:'D','No annealing':'A'}
const fields=['試料番号','MgO 粒径（nm）','成形圧力（MPa）','熱処理温度（°C）','時間（min）','雰囲気','密度（g/cm³）','保磁力・実測（A/m）','共鳴周波数（kHz）','直流透磁率','3 kHz の透磁率','保磁力・予測（A/m）']
const env=ref(''),size=ref(''),x=ref(7),chosen=ref(1)
const rows=computed(()=>all.filter(r=>(!env.value||r[5]===env.value)&&(!size.value||r[1]===size.value)))
const current=computed(()=>rows.value.find(r=>r[0]===chosen.value)||rows.value[0])
const pairs=computed(()=>rows.value.map(r=>[r[7],r[11]]))
const labels=computed(()=>rows.value.map(r=>'No. '+r[0]+'　'+atmos[r[5]]))
const mae=j=>average(rows.value.map(r=>Math.abs(r[j]-r[7]))).toFixed(1)
const ranges={1:[0,1000],2:[500,1300],3:[0,900],6:[6,8],7:[200,850],9:[40,140]}
const output=(write=save)=>write('composites',['row','MgO_nm','pressure_MPa','T_C','time_min','atmosphere','density_g_cm3','Hc_measured_A_m','resonance_kHz','mu_DC','mu_3kHz','Hc_LOO_5NN_A_m','Hc_LOO_mean_A_m'],rows.value,'Bussei.jp / leave-one-out 5NN and training mean')
</script>
<template>
 <div class="controls">
  <label>横軸<select v-model="x"><option v-for="k in [7,2,3,1,6,9]" :key="k" :value="k">{{fields[k]}}</option></select></label>
  <label>熱処理<select v-model="env"><option value="">すべて</option><option v-for="(name,k) in atmos" :value="k" :key="k">{{name}}</option></select></label>
  <label>MgO 粒径<select v-model="size"><option value="">すべて</option><option v-for="n in unique(data.map(r=>r[1])).sort((a,b)=>a-b)" :key="n" :value="n">{{n}} nm</option></select></label>
  <span>{{rows.length}} 件</span><button class="export push" @click="output()" :disabled="!rows.length">実測値と予測値をCSVで保存</button>
  <MlLink :output="output" :disabled="!rows.length"/>
 </div>
 <div class="workspace" v-if="current">
  <section class="chart">
   <div class="row"><h3>{{x===7?'実測値と予測値の比較':'保磁力と'+fields[x].split('（')[0]}}</h3></div>
   <PredictionPlot v-if="x===7" :pairs="pairs" target="保磁力（A/m）" :labels="labels" :active="rows.indexOf(current)" @select="chosen=rows[$event][0]"/>
   <Axes v-else :x="ranges[x]" :y="ranges[7]" :xlabel="fields[x]" :ylabel="fields[x===7?11:7]" v-slot="{sx,sy}">

    <circle v-for="r in rows" :key="r[0]" class="plot-point" :class="['group-'+colors[r[5]],{mark:current===r}]" :cx="sx(r[x])" :cy="sy(r[x===7?11:7])" :r="current===r?8:5.5" fill="var(--point)" fill-opacity=".8" @click="chosen=r[0]" @pointerenter="chosen=r[0]"><title>No. {{r[0]}}　{{r[7]}} A/m</title></circle>
   </Axes>
   <div v-if="x!==7" class="legend"><span v-for="(label,k) in atmos" :key="k" :class="'group-'+colors[k]"><i/>{{label}}</span></div>
   <p class="readout">平均絶対誤差　5近傍法 {{mae(11)}} A/m　学習データの平均値 {{mae(12)}} A/m</p>
   <p class="hint">1件ずつ除外して残り273件から保磁力を予測しました。絞り込みは表示と誤差集計にのみ適用します。</p>
  </section>
  <aside class="detail">
   <div class="row"><h3>試料の詳細</h3><select :value="current[0]" @change="chosen=Number($event.target.value)" aria-label="試料番号"><option v-for="r in rows" :key="r[0]" :value="r[0]">No. {{r[0]}}</option></select></div>
   <dl><div v-for="j in [1,2,3,4,5,6,7,11,8,9,10]" :key="j"><dt>{{fields[j]}}</dt><dd>{{j===5?atmos[current[j]]:current[j]}}</dd></div></dl>
   <p class="small">入力は MgO 粒径、圧力、熱処理温度、時間、雰囲気です。特性の測定値は入力から除きました。新規材料や別の実験装置への適用性は未検証です。</p>
  </aside>
 </div>
 <p v-else>この熱処理条件と粒径の組み合わせに該当する実験がありません。<button class="link" @click="env='';size=''">すべての実験を表示</button></p>
</template>
