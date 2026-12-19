<script setup>
import {computed,ref,onMounted,shallowRef,watch} from 'vue'
import {makeTable} from './descriptors.mjs'
import {save} from './research.mjs'
import MlLink from './MlLink.vue'
const text=ref('formula\nFe78Si9B13\nFe80B20\nFe50Co50\nCoCrFeMnNi\nNi3Al\nAl2O3')
const error=ref('')
const table=shallowRef(),mode=ref('all'),failed=ref(false)
async function fetchTable(){
 failed.value=false
 try{const r=await fetch('/data/prop-elements.json');if(!r.ok)throw Error();table.value=await r.json()}catch{failed.value=true}
}
onMounted(fetchTable)
const result=computed(()=>{try{return makeTable(text.value,table.value,mode.value)}catch(e){return {error:e.message}}})
const target=ref('')
watch(text,()=>target.value='')
const original=computed(()=>result.value.error?[]:result.value.head.slice(0,mode.value==='basic'||!table.value?-7:-151))
const targets=computed(()=>original.value.filter((h,i)=>! /^(formula|組成式|組成)$/i.test(h.trim())&&result.value.valid.some(r=>String(r[i]??'').trim()!==''&&Number.isFinite(Number(r[i])))))
function pass(send){
 const {head,valid}=result.value
 if(!target.value)return send('local',head,valid,'組成式から生成した記述子です。予測したい物性や色分けに使う列を確認してください。')
 const i=original.value.findIndex(h=>/^(formula|組成式|組成)$/i.test(h.trim()))
 const j=head.indexOf(target.value),start=original.value.length
 send('descriptor',['formula',target.value,...head.slice(start)],valid.map(r=>[r[i],r[j],...r.slice(start)]),'入力した目的物性と生成した組成特徴量です。他の測定列は含みません。')
}
async function load(e){
 const f=e.target.files[0];e.target.value=''
 if(!f)return
 error.value=''
 try{
  if(f.size>5e6)throw Error()
  text.value=new TextDecoder('utf8',{fatal:true}).decode(await f.arrayBuffer())
 }catch{error.value='UTF-8のCSVを5 MB以内で選んでください。'}
}
</script>
<template>
 <div class="controls">
  <label>出力する特徴量<select v-model="mode"><option value="all">統合版　151列</option><option value="basic">基本の7列</option></select></label>
  <span v-if="mode==='all'">基本 7 ＋ 追加指標 14 ＋ Magpie 130（平均半径・平均電気陰性度の重複を除く）</span>
 </div>
 <div class="grid-two">
  <label>組成式を1行ずつ入力（先頭行は見出し）<textarea rows="7" v-model="text" spellcheck="false"/></label>
  <div>
   <label>組成式と目的物性を含むCSV<input type="file" accept=".csv,.txt" @change="load"/></label>
   <p class="small">組成の列名は formula または 組成式。強度や磁化など他の列もそのまま保持します。原子数比で入力し、質量比は先に<a href="https://tools.bussei.jp/tools/composition">換算</a>してください。</p>
   <p v-if="error" role="alert">{{error}}</p>
  </div>
 </div>
 <p v-if="mode==='all'&&!table">{{failed?'元素表の取得に失敗しました。':'元素表を読み込んでいます…'}} <button v-if="failed" @click="fetchTable">再試行</button></p>
 <p v-else-if="result.error" role="alert">{{result.error}}</p>
 <template v-else>
  <div class="controls">
   <strong>計算済み {{result.valid.length}} 件　除外 {{result.bad.length}} 件</strong>
   <button class="export" :disabled="!result.valid.length" @click="save('descriptors',result.head,result.valid)">記述子をCSVで保存</button>
   <label v-if="targets.length">機械学習の目的物性<select v-model="target"><option value="">すべての列を渡す</option><option v-for="h in targets" :key="h">{{h}}</option></select></label>
   <MlLink :disabled="result.valid.length<3" :output="pass"/>
  </div>
  <p v-for="msg in result.bad.slice(0,5)" :key="msg" role="alert">{{msg}}</p>
  <p class="small">先頭100行を表示。右にスクロールして各指標を確認できます。未収録の値は「—」で示し、CSVでは空欄にします。</p>
  <div class="tabular"><table><thead><tr><th v-for="h in result.head" :key="h">{{h}}</th></tr></thead>
  <tbody><tr v-for="(r,j) in result.valid.slice(0,100)" :key="j"><td v-for="(v,i) in r" :key="i">{{v==null?'—':typeof v==='number'?Number(v.toPrecision(6)):v}}</td></tr></tbody></table></div>
 </template>
</template>
