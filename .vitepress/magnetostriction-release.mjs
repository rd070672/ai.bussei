import {records,sources,firstFullText} from './theme/magnetostriction-data.mjs'
import rights from '../data/magnetostriction-rights.json' with {type:'json'}

// An ID alone is not evidence of permission.
export function selectRecords(entries,bibliography,decisions){
 if(decisions.length!==bibliography.length)throw Error('Review magnetostriction sources before publishing')
 const reviewed=bibliography.map(([,url],i)=>{
  const item=decisions[i]
  if(item.ref!==i+1 || item.url!==url)throw Error('Source mismatch: '+url)
  const enabled=['include','calculations'].includes(item.decision)
  if(enabled && !/^https:\/\/creativecommons\.org\/(licenses\/by\/[34]\.0|publicdomain\/zero\/1\.0)\/$/.test(item.license))throw Error('Unapproved licence: '+url)
  return {...item,count:0}
 })
 const selected=entries.filter(r=>{
  const p=reviewed[r.ref-1]
  if(!p || (r.doi && r.doi!==p.doi))throw Error('Unknown magnetostriction source '+r.ref)
  if(p.decision!=='include' && !(p.decision==='calculations' && r.type.includes('計算')))return false
  p.count++
  return true
 })
 return {records:selected,sources:bibliography,rights:reviewed,firstFullText,reviewDate:'2026-12-21'}
}
export const release=selectRecords(records,sources,rights)
