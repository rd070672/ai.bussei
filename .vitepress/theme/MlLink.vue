<script setup>
import {useRouter} from 'vitepress'
import {stage} from './ml-share.mjs'
import {preset} from './ml-data.mjs'
const props=defineProps({output:Function,name:String,rows:Array})
const router=useRouter()
async function transfer(){
 if(props.output)props.output(stage)
 else{
  const {key,header,rows,note}=await preset(props.name,()=>props.rows)
  stage(key,header,rows,note)
 }
 router.go('/ml')
}
</script>
<template><button type="button" class="secondary ml-pass" @click="transfer">このデータを解析 →</button></template>
