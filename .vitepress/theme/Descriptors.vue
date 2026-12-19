<script setup>
import {computed,ref} from 'vue'
import {makeTable} from './descriptors.mjs'
import {save} from './research.mjs'
import MlLink from './MlLink.vue'
const text=ref('formula\nFe78Si9B13\nFe80B20\nFe50Co50\nCoCrFeMnNi\nNi3Al\nAl2O3')
const error=ref('')
const result=computed(()=>{try{return makeTable(text.value)}catch(e){return {error:e.message}}})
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
 <div class="grid-two">
  <label>組成式を1行ずつ入力（先頭行は見出し）<textarea rows="7" v-model="text" spellcheck="false"/></label>
  <div>
   <label>組成式と目的物性を含むCSV<input type="file" accept=".csv,.txt" @change="load"/></label>
   <p class="small">組成の列名は formula または 組成式。強度や磁化など他の列もそのまま保持します。原子数比で入力し、質量比は先に<a href="https://tools.bussei.jp/tools/composition">換算</a>してください。</p>
   <p v-if="error" role="alert">{{error}}</p>
  </div>
 </div>
 <p v-if="result.error" role="alert">{{result.error}}</p>
 <template v-else>
  <div class="controls">
   <strong>計算済み {{result.valid.length}} 件　除外 {{result.bad.length}} 件</strong>
   <button class="export" :disabled="!result.valid.length" @click="save('descriptors',result.head,result.valid)">記述子をCSVで保存</button>
   <MlLink :disabled="result.valid.length<3" :output="send=>send('local',result.head,result.valid,'組成式から生成した記述子です。予測したい物性や色分けに使う列を確認してください。')"/>
  </div>
  <p v-for="msg in result.bad.slice(0,5)" :key="msg" role="alert">{{msg}}</p>
  <p class="small">先頭100行を表示。未収録の値は「—」で示し、CSVでは空欄にします。</p>
  <div class="tabular"><table><thead><tr><th v-for="h in result.head" :key="h">{{h}}</th></tr></thead>
  <tbody><tr v-for="(r,j) in result.valid.slice(0,100)" :key="j"><td v-for="(v,i) in r" :key="i">{{v==null?'—':typeof v==='number'?Number(v.toPrecision(6)):v}}</td></tr></tbody></table></div>
 </template>
</template>
