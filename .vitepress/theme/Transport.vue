<script setup>
import MlLink from './MlLink.vue'
import {ref,computed,shallowRef} from 'vue'
import {line,num,unique} from './atlas.mjs'
import {inputTable} from './measure.mjs'
import {drude,harmonics,orbit} from './transport.mjs'
import {save} from './research.mjs'
import Figure from './Figure.vue'
const {data}=defineProps({data:Array})
const mode=ref('field'),temp=ref(2),channel=ref(1),n=ref(1),p=ref(1),muN=ref(4500),muP=ref(2800)
const local=shallowRef(null),message=ref(''),file=ref()
function clear(){local.value=null;message.value='';if(file.value)file.value.value=''}
async function load(e){
 const f=e.target.files[0];if(!f)return
 try{
  if(f.size>2e6)throw Error('2 MB 以下のCSVを指定してください。')
  const s=await f.text()
  if(file.value?.files[0]!==f)return
  const points=inputTable(s,mode.value==='angle'?2:3)
  if(mode.value==='angle'){
   if(points.some(([v])=>v<0||v>360))throw Error('角度は 0〜360° の範囲で入力してください。')
   harmonics(points)
  }else if(!points.some(([v])=>v===0))throw Error('基準となる0 Tの行が必要です。')
  local.value=points;message.value=''
 }catch(err){clear();message.value=err.message}
}
const measured=computed(()=>data.filter(r=>r[0]===temp.value&&r[3]===channel.value))
const field=computed(()=>local.value||drude(n.value,p.value,muN.value,muP.value))
const mr=computed(()=>{
 const base=field.value.find(r=>r[0]===0)?.[1]
 return base?field.value.map(([b,r])=>[b,100*(r/base-1)]):[]
})
const angle=computed(()=>local.value||Array.from({length:180},(_,i)=>[2*i,4*Math.cos(i*Math.PI/45)+1.5*Math.sin(i*Math.PI/22.5)]))
const spec=computed(()=>harmonics(angle.value))
const axes=ref([.12,.08,.21]),theta=ref(35)
const orbits=computed(()=>Array.from({length:181},(_,i)=>orbit(...axes.value,i)))
const section=computed(()=>orbits.value[theta.value])
const scale=computed(()=>112/Math.max(...axes.value))
function output(write=save){
 if(mode.value==='fermi')return write('local',['model','kx_inv_A','ky_inv_A','kz_inv_A','theta_deg','area_inv_A2','frequency_T','radius_xz_inv_A'],orbits.value.map(r=>['ellipsoid',...axes.value,...r]))
 if(mode.value==='field')return write('transport',['temperature_K','field_T','resistivity_uOhm_cm','channel','measured_temperature_K','source_row'],measured.value,'EuIn2As2 / units converted, temperature grouped')
 if(mode.value==='angle')return write('local',['angle_deg',local.value?'local_MR_pct':'model_MR_pct'],angle.value)
 write('local',['field_T','rho_xx_uOhm_cm','rho_xy_uOhm_cm','MR_pct','origin','n_1e19_cm3','p_1e19_cm3','mu_n_cm2_Vs','mu_p_cm2_Vs'],field.value.map((r,i)=>[...r,mr.value[i]?.[1],...(local.value?['local',null,null,null,null]:['Drude model',n.value,p.value,muN.value,muP.value])]))
}
</script>
<template>
 <div class="controls">
  <label>解析方法<select v-model="mode" @change="clear"><option value="field">EuIn₂As₂ の磁場掃引</option><option value="two">磁気抵抗とホール抵抗率</option><option value="angle">角度依存性とフーリエ解析</option><option value="fermi">楕円体フェルミ面と量子振動</option></select></label>
  <template v-if="mode==='field'"><label>温度<select v-model="temp"><option v-for="t in unique(data.map(r=>r[0]))" :key="t" :value="t">{{t}} K</option></select></label>
  <label>測定チャンネル<select v-model="channel"><option :value="1">ch 1</option><option :value="2">ch 2</option></select></label></template>
  <button class="export push" @click="output()">CSVで保存</button>
  <MlLink :output="output" />
 </div>
 <div v-if="mode==='field'" class="workspace">
  <section class="chart"><Figure x="印加磁場（T）" y="抵抗率（μΩ cm）" :lines="[line('EuIn₂As₂　'+temp+' K ・ ch '+channel,measured.map(r=>r.slice(1,3)))]"/></section>
  <aside class="detail"><h3>往復掃引の実測値</h3><p>測定順のまま {{measured.length}} 点を結んでいます。磁場を下げたときと上げたときで、曲線が重ならない範囲を探してください。</p><p class="small">配布ファイルの ch 1、ch 2 を表示します。電極配置を確定できないため、チャンネル名を残し、縦・横成分の割り当てや対称化は行っていません。</p></aside>
 </div>
 <template v-else-if="mode==='fermi'">
  <div class="readout">計算例 ・ 楕円体の中心を通り、磁場に垂直な断面を求めます。磁場は z 軸から x 軸に向けて回転します。</div>
  <div class="controls">
   <label v-for="(v,i) in axes" :key="i">{{'xyz'[i]}} 方向の半径（Å⁻¹） {{v}}<input v-model.number="axes[i]" type="range" min=".01" max=".4" step=".01"></label>
   <label>磁場の角度 θ　{{theta}}°<input v-model.number="theta" type="range" min="0" max="180"></label>
  </div>
  <div class="workspace">
   <section class="chart"><Figure x="磁場の角度（°）" y="量子振動の周波数（T）" :lines="[line('楕円体モデル',orbits.map(r=>[r[0],r[2]]))]" :active="[theta,section[2]]"/>
    <p class="lab-note">半径を3方向で等しくすると、磁場を回しても断面積は一定です。z 方向だけを伸ばし、0°と90°で比較してみてください。</p>
   </section>
   <aside class="detail"><h3>フェルミ面の xz 断面</h3>
    <svg viewBox="-160 -160 320 320" role="img" aria-label="楕円の中心を通る磁場と垂直な軌道の直径">
     <path d="M-140 0H140M0 -140V140" stroke="currentColor" opacity=".3"/>
     <g fill="currentColor"><text x="145" y="5">x</text><text y="-145" x="-5">z</text></g>
     <ellipse :rx="scale*axes[0]" :ry="scale*axes[2]" stroke="currentColor" fill="currentColor" fill-opacity=".06"/>
     <g :transform="'rotate('+theta+')'">
      <path d="M0 0V-131M-6 -121L0 -131L6 -121" fill="none" stroke="var(--vp-c-brand-1)" stroke-width="3"/>
      <line :x1="-scale*section[3]" :x2="scale*section[3]" stroke="currentColor" stroke-width="3"/>
     </g>
    </svg>
    <p>矢印が磁場、太線が軌道の直径です。もう一方の半径は y 方向です。</p>
    <dl><div><dt>極値断面積</dt><dd>{{num(section[1])}} Å⁻²</dd></div><div><dt>振動周波数</dt><dd>{{num(section[2])}} T</dd></div></dl>
    <p class="small">オンザガーの関係 F = ℏA / (2πe) を用いています。特定の物質のバンド計算は含みません。</p>
   </aside>
  </div>
 </template>
 <template v-else>
  <div class="readout">{{local?'手元の測定データ':mode==='two'?'計算例 ・ 2キャリアのドルーデモデル':'計算例 ・ MR = 4 cos(2θ) + 1.5 sin(4θ) %'}}</div>
  <template v-if="mode==='two'">
   <div v-if="!local" class="controls"><label>電子密度 n（10¹⁹ cm⁻³） {{n}}<input v-model.number="n" type="range" min=".1" max="4" step=".1"></label>
    <label>正孔密度 p（同単位） {{p}}<input v-model.number="p" type="range" min="0" max="4" step=".1"></label>
    <label>電子移動度（cm²/Vs） {{muN}}<input v-model.number="muN" type="range" min="100" max="12000" step="100"></label>
    <label>正孔移動度（cm²/Vs） {{muP}}<input v-model.number="muP" type="range" min="100" max="12000" step="100"></label></div>
   <div class="workspace">
    <section class="chart"><Figure v-if="mr.length" x="磁場（T）" y="磁気抵抗比（%）" :lines="[line('ゼロ磁場基準',mr)]"/><p v-else>ゼロ磁場の抵抗率が0です。</p></section>
    <section class="chart"><Figure x="磁場（T）" y="ホール抵抗率（μΩ cm）" :lines="[line('横方向',field.map(r=>[r[0],r[2]]),'D')]"/></section>
   </div>
  </template>
  <div v-else class="workspace">
   <section class="chart"><Figure x="角度（°）" y="磁気抵抗比（%）" :lines="[line('角度掃引',angle)]"/></section>
   <aside class="detail"><h3>フーリエ振幅</h3><dl><div v-for="r in spec" :key="r[0]"><dt>{{r[0]}} 次</dt><dd>{{num(+r[3].toFixed(9))}} %</dd></div></dl>
    <button class="link" @click="save('local',['order','cos_pct','sin_pct','amplitude_pct'],spec)">係数をCSVで保存</button></aside>
  </div>
  <p class="lab-note">端末内で解析します。見出し付きCSVに{{mode==='angle'?'角度（0°から360°未満の等間隔）、MR（%）の2列':'磁場（T）、縦抵抗率、ホール抵抗率（ともに μΩ cm）の3列。最初の0 Tを基準とするため0 Tの測定'}}を含めてください。</p>
  <input type="file" ref="file" accept=".csv" @change="load"><button class="link" v-if="local" @click="clear">計算例に戻す</button><p role="alert">{{message}}</p>
 </template>
 <p class="lab-note">非磁性金属・半金属702物質の計算データは <a href="https://arxiv.org/abs/2612.19262">MTDB の論文</a>から参照できます。このページの実測データと計算例は独立したものです。</p>
</template>
