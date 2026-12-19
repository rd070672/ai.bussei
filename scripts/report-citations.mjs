import {sources} from '../.vitepress/theme/research.mjs'

// Keep each material dataset in the first-citation order of the generated tables.
export function citeReport(markdown) {
 const keys=[]
 const body=markdown.replace(/\[[^\]\n]+\]\(\/ml\?data=([a-z]+)[^)]*\)/g,(link,id)=>{
  const key=id==='mn'?'xanes':id
  if(!Object.hasOwn(sources,key))throw Error('未登録の出典 '+key)
  if(!keys.includes(key))keys.push(key)
  return link+' <sup><a href="#cite-'+key+'">['+(keys.indexOf(key)+1)+']</a></sup>'
 })
 if(!keys.length)throw Error('参照データが見つかりません')
 return body.trimEnd()+'\n\n<script setup>\nimport References from "../.vitepress/theme/References.vue"\n</script>\n\n<References :entries=\''+JSON.stringify(keys)+'\' />\n'
}
