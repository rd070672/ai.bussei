<script setup>
import ResetButton from './ResetButton.vue'
import {shallowRef,ref,onMounted} from 'vue'
import {useData} from 'vitepress'
import {sources} from './research.mjs'
const {page}=useData()
const {name}=defineProps({name:String})
const data=shallowRef(null),failed=ref(false)
const source=sources[name]
const version=ref(0)
const hasFile=ref(false)
function restore(){
 hasFile.value=false
 version.value++
}
function checkFile(event){
 if(event.target.type==='file')hasFile.value=!!event.target.files?.length
}
async function load(){
 failed.value=false
 if(name==='local'||name==='ml'){data.value=[];return}
 try{
  const response=await fetch('/data/'+(name==='trends'?'papers':name)+'.json')
  if(!response.ok)throw Error('fetch')
  const rows=await response.json()
  if(!rows.length)throw Error('empty')
  data.value=rows
 }catch{failed.value=true}
}
onMounted(load)
</script>
<template>
 <main class="bussei-frame explorer lab" :class="'lab-'+name">
  <nav class="crumb"><a href="/#catalog">AI</a> / {{page.title}}</nav>
  <header class="heading"><div><h1>{{page.title}}</h1><p>{{page.description}}</p></div>
   <ResetButton v-if="data" @reset="restore"
     :confirm-reset="hasFile ? '読み込んだCSVを画面から外します。元のファイルは変更されません。初期状態に戻しますか？' : ''" />
  </header>
  <p v-if="failed" class="empty" role="alert">データを取得できませんでした。<button class="link" @click="load">再試行</button></p>
  <div v-else-if="data" :key="version" @change="checkFile"><slot :data="data"/></div>
  <p v-else class="empty" role="status">データを読み込んでいます…</p>
  <footer class="references">
   <p v-if="source">出典　<a :href="source[1].startsWith('10.')?'https://doi.org/'+source[1]:name==='papers'?'https://info.arxiv.org/help/api/tou.html':source[1]">{{source[0]}}</a> · <a :href="source[2]">{{['trends','papers'].includes(name)?'CC0 1.0':source[2].endsWith('license.txt')?'MIT':'CC BY 4.0'}}</a>　収録範囲、加工内容、引用文献は<a :href="'/about#'+(['core','magnets','xanes','glassmd','coatings','process','transport','trends'].includes(name)?name:'datasets')">データの出典</a>をご覧ください。</p>
   <nav><a href="/#catalog">← データ一覧</a><a v-if="name!=='ml'" href="/ml">材料データの機械学習 →</a><a href="/local" v-if="source">保存したCSVから行と列を選ぶ →</a></nav>
  </footer>
 </main>
</template>
