import {downloadResult} from './interaction-events.mjs'
import {strToU8,zipSync} from 'fflate'
import {sources,rights,reviewDate} from './magnetostriction-public.mjs'
import xafsReferences from '../../data/xafs-references.json' with {type:'json'}
import {encode,sources as datasets} from './research.mjs'

const cc='https://creativecommons.org/licenses/by/4.0/'
const references={
 xafs:['Zichang Lin (2025). Experimental XANES Dataset for CGXAS Model.',
  'https://doi.org/10.5281/zenodo.17356346','https://doi.org/10.1016/j.newton.2026.100678',
  'Ti・S・Fe K端の実測点を収録。解析には相対エネルギー軸へ補間した値を使用します。原測定の出典は配布元の文献一覧も参照してください。',
  'Measured Ti, S and Fe K edges. Analysis uses interpolation onto a relative energy grid. See the deposit for the original measurement references.'],
 xanes:['T. Chamarelli Felipe, A. Ferraz, D. Galante, S. Bernardini and C. Millo (2026). Fe and Mn K-edge XANES reference standards.',
  'https://doi.org/10.5281/zenodo.22554443','https://doi.org/10.1038/s41598-026-75019-9',
  'Fe・Mn K端の標準試料。0.5 eV間隔に線形補間し、両端各10点の平均で規格化しました。利用者の測定値には配布元のライセンスを適用しません。',
  'Fe and Mn K-edge standards. Linear interpolation at 0.5 eV intervals and normalization using the first and last ten points. The licence covers the reference data only. It does not cover measurements supplied by the user.'],
 'full-cubic-dos':['Terumasa Tadano. HeuslerDB_elecDOS_ver1.0, NIMS.',
  'https://doi.org/10.48505/nims.5794','https://www.nims.go.jp/group/spintheory/database/electronic_dos/',
  '立方晶フルホイスラー合金の状態密度から指標を算出しました。','Descriptors derived from electronic densities of states for cubic full-Heusler alloys.']
}
export function sourceText(key,filename,count,processing,refs){
 const lines=['Bussei Data & AI   |   出典と利用条件 / Sources and terms','',filename,
  'データ行数 / Data rows   '+count,'出典確認日 / Sources checked   '+(['xanesMdr','xanesLisa','xanesCd'].includes(key)?'2026-12-31':reviewDate),
  '抽出・加工 / Processed by   Bussei.jp','https://ai.bussei.jp/about','',processing||key,'']
 if(key==='screening'){
  lines.push('Europe PMC   https://europepmc.org/','https://ai.bussei.jp/magnetostriction#sources',
   '文献検索の書誌情報です。本文や表、数値の再配布条件は各原典で確認してください。',
   'Bibliographic screening log only. Use the DOI or PMCID to check the terms for each article, table or dataset.')
 }else if(key==='orbital-template'||key==='orbital'){
  lines.push('Bussei.jp   https://ai.bussei.jp/magnetostriction#ms-bruno','P. Bruno (1989)   https://doi.org/10.1103/PhysRevB.39.865',
   '入力例は説明用の仮定値です。利用者が入力したデータの利用条件は元の資料に従います。',
   'The template uses illustrative values. The original terms of use apply to your own input data.')
 }else if(['xanesMdr','xanesLisa','xanesCd'].includes(key)){
  if(!refs?.length)throw Error('Missing XANES source DOIs')
  lines.push(datasets[key][0])
  if(key==='xanesMdr')lines.push('Selected individual spectra from MDR XAFS DB, NIMS. https://doi.org/10.48505/nims.1447',
   'https://doi.org/10.1080/27660400.2023.2197518')
  lines.push('Linear interpolation at 0.5 eV intervals. First and last ten points normalized to means of 0 and 1.',
   'CC BY 4.0   '+cc+'   (listed spectra only, excluding user measurements)',
   ...[...new Set(refs)].map(id=>'https://doi.org/'+id),'')
 }else if(key.startsWith('magnetostriction')){
  lines.push('https://ai.bussei.jp/magnetostriction#sources',
   '文献値の抽出、単位と組成表記の整理を行いました。図からの概算値、換算値、計算値を含む場合があります。',
   'Numerical values were selected and units and formulas standardized. Values may include estimates from figures, conversions and calculations.',
   '組成別の解析では同じ組成の中央値を使用します。予測・交差検証の結果は Bussei.jp による計算です。',
   'Composition analyses use medians. Predictions and cross-validation results were computed by Bussei.jp.',
   'https://ai.bussei.jp/magpie-license.txt','')
  const ids=[...new Set(refs)].sort((a,b)=>a-b)
  if(!ids.length)throw Error('No source for magnetostriction export')
  for(const id of ids){
   const item=rights[id-1]
   if(!item?.count)throw Error('Uncleared source '+id)
   lines.push('['+id+'] '+sources[id-1][0],item.url)
   if(item.doi)lines.push('https://doi.org/'+item.doi)
   lines.push((item.license.includes('/zero/')?'CC0 1.0':item.license.includes('/3.0/')?'CC BY 3.0':'CC BY 4.0')+'   '+item.license,'')
  }
 }else{
  const info=references[key==='mn'?'xanes':key]
  if(!info)throw Error('Unknown dataset '+key)
  lines.push(...info,'CC BY 4.0   '+cc,'')
  if(key==='xafs')lines.push('以下は配布元が示したデータセット全体の参考文献です。個々の測定との対応は示されていません。',
   'References listed by the depositor for the complete collection (not assigned to individual scans)',...xafsReferences,'')
 }
 lines.push('CC BY の資料を利用する際は著者、出典、ライセンスへのリンクと変更内容を明記してください。第三者の図表などの利用条件は原典でご確認ください。',
  'For CC BY material, credit the authors, link to the source and licence, and identify any changes. Check the original publication for third-party material.')
 return '\uFEFF'+lines.join('\r\n')+'\r\n'
}
export function archive(key,filename,csv,count,processing,refs){
 return zipSync({[filename]:strToU8(csv),'SOURCES.txt':strToU8(sourceText(key,filename,count,processing,refs))},{level:4})
}
export function saveArchive(key,header,rows,processing,refs){
 if(refs&&!Array.isArray(refs))refs=Object.values(refs).flat()
 if(!rows.length)return
 const basename='bussei-'+key+'-'+rows.length
 const csv=encode(header,rows,key,processing)
 const bytes=archive(key,basename+'.csv',csv,rows.length,processing,refs)
 const a=document.createElement('a')
 a.download=basename+'.zip'
 a.href=URL.createObjectURL(new Blob([bytes],{type:'application/zip'}))
 document.body.appendChild(a);downloadResult(a);a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
