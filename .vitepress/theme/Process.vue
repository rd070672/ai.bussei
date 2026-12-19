<script setup>
import MlLink from './MlLink.vue'
import {processTable} from './ml-data.mjs'
import {computed,ref,watch} from 'vue'
import {save} from './research.mjs'
import {sample,selection,unique,num} from './atlas.mjs'
import Figure from './Figure.vue'
import Records from './Records.vue'
const {data}=defineProps({data:Array})
const labels={UTS:'引張強さ',YS:'降伏強さ',hardness:'硬さ',elongation_total:'全伸び',elongation_uniform:'均一伸び',impact_energy:'衝撃吸収エネルギー',fracture_toughness:'破壊靱性',fatigue_limit:'疲労限度',reduction_of_area:'絞り'}
const kinds={base:'母材',AM:'積層造形',HAZ:'熱影響部',joint:'継手',weld_metal:'溶接金属',clad_or_deposit:'被覆・堆積層'}
const property=ref('UTS'),unit=ref('MPa'),q=ref(''),scope=ref(true),kind=ref(''),axis=ref(19),heat=ref(false)
const units=computed(()=>unique(data.filter(r=>r[1]===property.value).map(r=>r[3])))
watch(property,()=>{unit.value=units.value[0]})
const rows=computed(()=>{
 const terms=q.value.toLowerCase().trim().split(/\s+/)
 return data.filter(r=>r[1]===property.value&&r[3]===unit.value&&(!scope.value||r[5]==='measured_this_work')&&(!kind.value||r[16]===kind.value)&&(!heat.value||r[17]==='explicit')&&
  (axis.value===19||r[15].trim()!==''&&Number.isFinite(+r[15]))&&terms.every(t=>[10,11,12,13,14,18].some(i=>r[i].toLowerCase().includes(t))))
})
const {current:c,chosen}=selection(rows)
const numeric=s=>Number(s.replace(/^(\d+),(\d{3})$/,'$1$2').replace(/ × 10\^/,'e'))
const dots=computed(()=>sample(rows.value.filter(r=>Number.isFinite(numeric(r[2])))).map(r=>[+r[axis.value],numeric(r[2]),r,r[17]==='explicit'?'D':'A',r[10]]))
const names=['measurement_id','property','value','unit','value_stat','value_nature','orientation','test_method','source_location','state_id','designation','steel_class','wt_pct','processing','heat_treatment','temperature_C','specimen','heat_treatment_status','paper_doi','year']
</script>
<template>
 <div class="controls">
  <label>物性<select v-model="property"><option v-for="(v,k) in labels" :value="k" :key="k">{{v}}</option></select></label>
  <label>単位・試験尺度<select v-model="unit"><option v-for="u in units" :key="u" :value="u">{{u||'未記載'}}</option></select></label>
  <label>試料<select v-model="kind"><option value="">すべて</option><option v-for="(v,k) in kinds" :value="k" :key="k">{{v}}</option></select></label>
  <label>鋼種・処理・DOI<input type="search" v-model="q" placeholder="例　316L"></label>
  <label>横軸<select v-model="axis"><option :value="19">発表年</option><option :value="15">試験温度</option></select></label>
  <button class="export push" :disabled="!rows.length" @click="save('process',names,rows,'Literature data, original units; filtered selection')">{{rows.length}}件をCSVで保存</button>
  <MlLink :disabled="!rows.length" :output="send=>send('process',...processTable(rows,property+'_'+unit))"/>
 </div>
 <div class="checks"><label><input v-model="scope" type="checkbox">各論文で測定した値のみ</label><label><input v-model="heat" type="checkbox">熱処理の明記あり</label></div>
 <div v-if="c" class="workspace">
  <section class="chart"><h3>{{unique(rows.map(r=>r[18])).length}} 論文 ・ {{unique(rows.map(r=>r[9])).length}} 材料状態</h3>
   <div class="legend"><span class="group-D"><i/>熱処理の明記あり</span><span class="group-A"><i/>その他</span></div>
   <Figure :x="axis===19?'発表年':'試験温度（°C）'" :y="labels[property]+'（'+unit+'）'" :dots="dots" :active="[+c[axis],numeric(c[2])]" @choose="chosen=$event"/>
   <p class="lab-note">図は最大1,500点、一覧とCSVは条件に合う全件です。試験温度の比較では単一の数値がある記録を使います。平均や範囲端も原文の1記録として扱うため、独立した試験数とは異なります。</p>
   <p v-if="!scope">規格値・先行研究の引用なども含みます。測定値の解析には「各論文で測定した値のみ」を選択してください。</p>
   <a href="/steel">鋼の強度と延性の比較へ →</a>
  </section>
  <aside class="detail">
   <h3>{{c[10]||c[9]}}</h3>
   <div class="readout">{{labels[property]}}　{{c[2]}} {{c[3]}} ・ {{c[4]}}<br>{{c[5]}}</div>
   <p v-for="[i,k] in [[12,'組成（質量%）'],[13,'加工工程'],[14,'熱処理'],[7,'試験方法'],[15,'試験温度（°C）']]" :key="i" class="small"><b>{{k}}</b><br>{{c[i]||'未記載'}}</p>
   <a :href="'https://doi.org/'+c[18]">原論文 ↗</a>　{{c[8]}}
   <p class="small">文献からの自動抽出値です。使用前に必ず出典の表・測定条件と照合してください。</p>
  </aside>
 </div>
 <p v-else class="empty">該当する値がありません。単位や試料条件を変更してください。</p>
 <Records :rows="rows" :current="c" :cols="[[0,'測定ID'],[10,'鋼種'],[2,'値'],[3,'単位'],[4,'統計量'],[15,'試験温度（°C）'],[19,'年']]" @choose="chosen=$event"/>
</template>
