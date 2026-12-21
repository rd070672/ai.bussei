import release from '../../data/magnetostriction-public.json' with {type:'json'}
import {tableFor} from './magnetostriction-fields.mjs'
export * from './magnetostriction-fields.mjs'
export const {records,sources,rights,firstFullText,reviewDate}=release
export function literatureTable(rows=records){
 const table=tableFor(records,sources,rows)
 table.header.push('license_url','processing')
 table.values.forEach((line,i)=>{
  const item=rights[rows[i].ref-1]
  if(!item?.count)throw Error('Source not cleared')
  line.push(item.license,'Bussei.jp: selected numerical data, standardized notation and units. See locator and conversion columns.')
 })
 return table
}
