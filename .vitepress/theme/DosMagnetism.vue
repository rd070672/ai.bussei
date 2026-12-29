<script setup>
import PredictionPlot from './PredictionPlot.vue'
const activePrediction=ref(0)
import SourceZip from './SourceZip.vue'
import {computed,ref,shallowRef,onMounted} from 'vue'
import {records,sources} from './magnetostriction-public.mjs'
import {validate} from './magnetostriction.mjs'
import {matchLocalDos,joinDos,dosInputs,dosModel,targets,doi} from './magnetic-dos.mjs'
import FeatureRank from './FeatureRank.vue'
import {save} from './research.mjs'
import MlLink from './MlLink.vue'
const props=defineProps({table:Object})
const original=shallowRef([]),local=shallowRef(null),csvError=ref('')
const entries=computed(()=>local.value?.rows??original.value)
async function loadLabels(event){
 const file=event.target.files?.[0]
 if(!file)return
 event.target.value=''
 csvError.value=''
 try{
  if(file.size>1000000)throw Error('CSV は 1 MB 以内にしてください。')
  local.value=matchLocalDos(await file.text(),original.value,props.table)
  target.value=matched.value.length?'lambda':'split'
  noCo3.value=false;activePrediction.value=0;symbol.value=''
 }catch(e){csvError.value=e.message}
}
const header=shallowRef([]),failed=ref(false),target=ref('split'),noCo3=ref(false),symbol=ref('')
async function load(){
 failed.value=false
 try{
  const res=await fetch('/data/magnetostriction-dos.json')
  if(!res.ok)throw Error()
  const data=await res.json()
  header.value=data[0]
  original.value=joinDos(data,records,props.table)
 }catch{failed.value=true}
}
onMounted(load)
const matched=computed(()=>entries.value.filter(r=>r.lambda!=null))
const subset=computed(()=>entries.value.filter(r=>Number.isFinite(r[target.value])&&
 (target.value==='lambda'?(!noCo3.value||r.family!=='Co₃Z'):r.formula.toLowerCase().includes(symbol.value.toLowerCase().trim()))))
const inputs=computed(()=>dosInputs(subset.value,header.value,target.value))
const model=computed(()=>dosModel(subset.value))
const check=computed(()=>target.value==='lambda'?validate(model.value,1):null)
const groups=computed(()=>subset.value.map(r=>r.family||'他の立方晶'))
const fmt=x=>Number.isFinite(x)?x.toFixed(2):'—'
function csv(send=save){
 send('full-cubic-dos',[...header.value,'lambda100_ppm','lambda_source','DOS_source','license'],
  subset.value.map(r=>[...r.row,r.lambda,r.lambda!=null?(local.value?'local CSV':sources[0][1]):'',doi,'CC BY 4.0 (DOS)']))
}
function transfer(send){
 send('magnetostriction',['formula','lambda100_ppm',...inputs.value.header],subset.value.map((r,i)=>[r.formula,r.lambda,...inputs.value.rows[i]]),
 local.value?'手元の磁歪と NIMS DOS を組成で照合。':'Co 系フルホイスラーの計算 λ₁₀₀ [1] と独立な NIMS の無ひずみ DOS 指標。組成で照合した探索用データです。','selected')
}
</script>
<template>
<section class="ms-data ms-dos">
 <div class="row"><h2>ホイスラー合金の電子状態</h2><button class="export" :disabled="!subset.length" @click="csv()">電子状態 CSV ↓</button><SourceZip :output="csv" :disabled="!subset.length"/></div>
 <p class="lab-note"><a href="https://www.nims.go.jp/group/spintheory/database/electronic_dos/">NIMS DXMag HeuslerDB</a> の立方晶フルホイスラー合金を対象に、状態密度とスピン分極率を比較します。</p>
 <p v-if="failed" role="alert">DOS データを読み込めませんでした。<button class="link" @click="load">再試行</button></p>
 <p v-else-if="!entries.length" role="status">電子状態を読み込んでいます…</p>
 <template v-else>
  <p class="lab-note">立方晶フルホイスラーの λ₁₀₀ を手元の CSV から照合できます。先頭行は <code>formula,lambda100_ppm</code>。同じ結晶相と条件の値を 1 組成 1 行で入力してください。ファイルは端末内で処理します。</p>
  <label>磁歪と DOS の照合 CSV<input type="file" accept=".csv,text/csv" @change="loadLabels"></label>
  <button v-if="local" class="link" @click="local=null;target='split';csvError=''">照合を解除</button>
  <p v-if="csvError" role="alert">{{csvError}}</p>
  <p v-if="local" class="lab-note">入力 {{local.count}} 件 ／ DOS と一意に対応 {{matched.length}} 件 ／ 6 変数がそろう組成 {{dosModel(matched).length}} 件。交差検証には 4 組成以上が必要です。</p>
  <p v-else-if="!matched.length" class="lab-note">公開分には照合可能な λ₁₀₀ がありません。CSV の読み込み後に予測を検証できます。</p>
  <p class="ms-stats">DOS {{entries.length.toLocaleString()}} 件　3d 重心差あり {{entries.filter(r=>r.split!=null).length.toLocaleString()}} 件<span v-if="matched.length">　λ₁₀₀ と照合 {{matched.length}} 組成</span></p>
  <div class="ms-line">
   <label>解析する物性<select v-model="target" aria-label="電子状態の目的変数"><option v-for="(title,k) in targets" :key="k" :hidden="k==='lambda'&&!matched.length" :disabled="k==='lambda'&&!matched.length"  :value="k">{{title}}</option></select></label>
   <label v-if="target==='lambda'&&!local" class="toggle"><input type="checkbox" v-model="noCo3">Co₃Z を除いて比較</label>
   <label v-else-if="target!=='lambda'">組成式に含む文字<input v-model="symbol" placeholder="例　Co2Mn"></label>
   <b>対象 {{subset.length.toLocaleString()}} 件</b>
  </div>
  <p v-if="target==='lambda'&&!local" class="lab-note">計算条件や原子体積の一致までは保証されません。Co₃Z に大きな負の値があり、系列間の違いが相関を支配する可能性があります。チェックの前後で順位と誤差を比べてください。</p>
  <p v-else class="lab-note">磁歪のない材料も含めて DOS 内の関係を探索します。目的変数の算出に直接使った列は除外します。</p>
  <FeatureRank archive-key="full-cubic-dos" :data="inputs" :target="targets[target]" :y="subset.map(r=>r[target])" :formulas="subset.map(r=>r.formula)" :groups="groups"/>
  <template v-if="check">
   <PredictionPlot :pairs="check.reference.map((v,i)=>[v,check.y[i]])" target="λ₁₀₀（ppm）" :labels="model.map(r=>r.formula)" :active="Math.min(activePrediction,model.length-1)" @select="activePrediction=$event"/>
   <p class="ms-stats">DOS からの λ₁₀₀ 予測　{{model.length}} 組成　MAE {{fmt(check.mae)}} ppm　学習平均 {{fmt(check.naive)}} ppm　R² {{fmt(check.r2)}}</p>
   <p class="lab-note">3d 重心差、上下スピン別の t₂g・e_g、3d 重なりの 6 変数による組成別交差検証（カーネル幅 1）。下の機械学習では全 DOS 特徴量から選べます。</p>
   <MlLink :output="transfer"/>
  </template>
  <details>
   <summary>DOS の定義と Bruno 近似の検証に必要な量</summary>
   <p>V は Å³/原子。DOS_up・down は E<sub>F</sub> ± 0.1 eV での平均（状態/eV/原子）、P はその差を和で割った値です。t₂g（xy、yz、xz）と e_g（z²、x²−y²）は同じ窓での Sc〜Zn サイト当たりの射影 DOS です。</p>
   <p>3d の重心・標準偏差・ピーク高さは E<sub>F</sub> 基準 −6〜+3 eV。d_overlap は上下の最小値の積分を最大値の積分で割った値、d_occ_diff は −6〜0 eV の積分差。d_split_eV は下向きと上向きの重心差で、交換分裂の目安にとどまります。必要な範囲のない値は欠測です。</p>
   <p>この DOS だけではスピン反転 SOC は決まりません。同じ構造・体積・計算条件で、方向別のひずみに対する異方性エネルギー、軌道磁気モーメント差、スピン反転項の傾きを求めてください。上の「電子状態から推定」で参照 B と Bruno 項の差を別途検証できます。<a href="#ms-miura">[理論 2]</a></p>
  </details>
 </template>
 <p class="lab-note">出典　<a :href="doi">T. Tadano, HeuslerDB_elecDOS v1.0, NIMS</a>（PDOS_json_full_cubic_241229、<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>）。Bussei.jp でエネルギー窓ごとに積分・加工。<a href="https://doi.org/10.1016/j.actamat.2025.121312">E. Xiao &amp; T. Tadano, Acta Mater. 297, 121312 (2025).</a></p>
</section>
</template>
