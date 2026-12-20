<script setup>
import {onMounted,ref} from 'vue'
import {notebook} from './notebook.mjs'
const props=defineProps({result:Object})
const english=ref(false),error=ref(false),ready=ref(false)
onMounted(()=>{english.value=document.documentElement.lang==='en'})
async function download(){
 try{
  error.value=false
  const result=props.result
  const response=await fetch('/notebook-engine.cjs')
  if(!response.ok)throw Error()
  const engine=await response.text()
  if(!engine.startsWith('// Bussei ML'))throw Error()
  const {xy,keep,ids,pred}=result
  const doc=notebook(result.input,{xy,keep,ids,pred},engine)
  const url=URL.createObjectURL(new Blob([JSON.stringify(doc)],{type:'application/x-ipynb+json'}))
  const a=document.createElement('a')
  a.href=url;a.download='Bussei-'+result.config.method+'.ipynb';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
  ready.value=true
 }catch{error.value=true}
}
</script>
<template>
 <details class="export-notebook" translate="no">
  <summary>{{english?'Open in Colab or Jupyter':'Colab／Jupyterで開く'}}</summary>
  <p>{{english?'The notebook contains the data used in this analysis. Keep confidential data in a local Jupyter session. Exact replay uses Node.js 18+ from Python.':'解析に使った列の値を含みます。機密データはローカルのJupyterで開いてください。ブラウザと同じ計算を行うセルではPythonからNode.js 18以上を呼び出します。'}}</p>
  <button class="secondary" @click="download">{{english?'Download notebook':'ノートブックを保存'}} (.ipynb)</button>
  <p v-if="ready"><a href="https://colab.research.google.com/" target="_blank" rel="noopener">Google Colab ↗</a> {{english?'Choose File → Upload notebook.':'の「ファイル」→「ノートブックをアップロード」から開けます。'}}</p>
  <p v-if="error" role="alert">{{english?'Download failed. Try again.':'保存できませんでした。再度お試しください。'}}</p>
 </details>
</template>
<style>.export-notebook{padding:14px 0;font-size:15px;line-height:1.7}.export-notebook summary{cursor:pointer;font-weight:600;color:var(--vp-c-brand-1)}.export-notebook p{max-width:56em;margin:10px 0}</style>
