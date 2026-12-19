<script setup>
import MlLink from './MlLink.vue'
import {ref,computed} from 'vue'
import {unique,num,selection} from './atlas.mjs'
import {save} from './research.mjs'
import Figure from './Figure.vue'
import Records from './Records.vue'
const {data}=defineProps({data:Array})
const q=ref(''),view=ref(0),rare=ref(''),stable=ref(false),crystal=ref('')
const names=['ID','組成式','磁気分極（T）','K a−c（MJ/m³）','凸包からの距離（meV/atom）','K d−a（MJ/m³）','磁気硬度 κ','磁気モーメント（μB/原子）','結晶系','元素','原子体積（Å³）','容易軸','UMAP 1','UMAP 2']
const modes=[[2,3,'磁気分極と異方性'],[2,4,'磁気分極と安定性'],[2,7,'原子あたりの磁気モーメント'],[12,13,'UMAP 特性マップ']]
const x=computed(()=>modes[view.value][0]),y=computed(()=>modes[view.value][1])
const hasRE=r=>r[9].some(e=>'Sc Y La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu'.split(' ').includes(e))
const subset=computed(()=>data.filter(r=>(!rare.value||hasRE(r)===(rare.value==='yes'))&&(!stable.value||r[4]!=null&&r[4]<=50)&&(!crystal.value||r[8]===crystal.value)&&q.value.trim().split(/\s+/).every(t=>/^[A-Z][a-z]?$/.test(t)?r[9].includes(t):r[1].toLowerCase().includes(t.toLowerCase())||r[0]===t)))
const rows=computed(()=>subset.value.filter(r=>r[x.value]!=null&&r[y.value]!=null))
const {chosen,current:c}=selection(rows)
const dots=computed(()=>rows.value.map(r=>[r[x.value],r[y.value],r,r[4]==null?'H':r[4]<=50?'D':'A',r[1]]))
const exportData=(write=save)=>write('magnets',['entry','formula','J_T','K_ac_MJ_m3','E_hull_meV_atom','K_da_MJ_m3','kappa','moment_muB_atom','system','elements','V_A3_atom','easy_axis','UMAP1','UMAP2'],rows.value,'NovoMag, derived per-atom values and UMAP')
</script>
<template>
 <div class="controls">
  <label>表示<select v-model="view"><option v-for="(m,i) in modes" :key="i" :value="i">{{m[2]}}</option></select></label>
  <label>元素・組成式<input type="search" v-model="q" placeholder="Fe Co"></label>
  <label>希土類<select v-model="rare"><option value="">すべて</option><option value="no">含まない</option><option value="yes">含む</option></select></label>
  <label>結晶系<select v-model="crystal"><option value="">すべて</option><option v-for="s in unique(data.map(r=>r[8]))" :key="s">{{s}}</option></select></label>
  <button class="export push" :disabled="!rows.length" @click="exportData()">{{rows.length}}件をCSVで保存</button>
  <MlLink :output="exportData" :disabled="!rows.length"/>
 </div>
 <div class="checks"><label><input type="checkbox" v-model="stable">凸包からの距離が50 meV/atom 以下</label><span>軸に必要な値の欠測 {{subset.length-rows.length}} 件</span></div>
 <div class="workspace" v-if="c">
  <section class="chart">
   <div class="legend">凸包からの距離　<span class="group-D"><i/>50 以下</span><span class="group-A"><i/>50 超</span><span class="group-H"><i/>未収録</span></div>
   <Figure :x="names[x]" :y="names[y]" :dots="dots" :active="[c[x],c[y]]" @choose="chosen=$event"/>
   <p class="lab-note">{{view===3?'磁気分極、原子あたりの磁気モーメントと体積、元素数の近い構造を可視化しています。軸に物理的な単位はありません。':'K a−c は磁化方向 a と c のエネルギー密度の差です。正なら a より c が低エネルギーです。'}} 50 meV/atom は候補を絞る目安です。合成の可否や実測保磁力を示すものではありません。</p>
  </section>
  <aside class="detail"><h3>{{c[1]}}　{{c[0]}}</h3><p>{{c[8]}} ・ {{hasRE(c)?'希土類を含む':'希土類を含まない'}}</p>
   <dl><div v-for="i in [2,3,4,5,6,7,10,11]" :key="i"><dt>{{names[i]}}</dt><dd>{{i===11?c[i]||'—':num(c[i])}}</dd></div></dl>
   <p class="small">Sc、Y、ランタノイドを希土類としています。点を選ぶと各計算値を確認できます。</p>
  </aside>
 </div>
 <p v-else class="empty">該当する計算がありません。表示する特性や元素を変更してください。</p>
 <Records :rows="rows" :current="c" :cols="[0,1,2,3,4,7,8].map(i=>[i,names[i]])" @choose="chosen=$event"/>
</template>
