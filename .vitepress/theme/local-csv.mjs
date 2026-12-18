// Quoted fields may contain commas, doubled quotes, CRLF or LF.
export function parseCsv(input){
 const s=input.replace(/^\uFEFF/,'')
 const rows=[]
 let line=[],field='',quoted=false,closed=false
 for(let i=0;i<=s.length;i++){
  const c=s[i]
  if(quoted){
   if(c===undefined)throw Error('引用符が閉じていません。')
   if(c!=='"')field+=c
   else if(s[i+1]==='"'){field+='"';i++}
   else{quoted=false;closed=true}
   continue
  }
  if(c===','||c==='\n'||c==='\r'||c===undefined){
   line.push(field);field='';closed=false
   if(line.length>300)throw Error('列数が300を超えています。')
   if(c!==','){
    if(c==='\r'&&s[i+1]==='\n')i++
    if(line.length>1||line[0]!=='')rows.push(line)
    if(rows.length>100001)throw Error('10万行を超えています。')
    line=[]
   }
  }else if(closed)throw Error('引用符の後の区切りを確認してください。')
  else if(c==='"'&&!field)quoted=true
  else field+=c
 }
 if(rows.length<2||rows.some(r=>r.length!==rows[0].length))throw Error('見出し行と各行の列数を確認してください。')
 return rows
}
