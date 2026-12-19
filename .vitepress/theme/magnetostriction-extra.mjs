// Citation IDs 1–10 must stay stable. Retain values before conversion for audit.
export function extend(records,sources){
 const exp='実験',dft='第一原理計算',bcc='bcc 系',fcc='fcc 系',lf='ラーベス相',gt='ガーネット'
 const film={method:'回転磁場・片持ち梁法',field:'1.2 kOe',specimen:'薄膜'}
 const metadata=[
  {method:'PBE・磁気異方性エネルギー'},
  {method:'DFT + U'},
  {method:'GGA'},
  {specimen:'バルク',conversion:'(3/2)λ × 2/3'},
  {temp:'室温'},
  {...film,specimen:'薄膜 100 nm',growth:'600 °C'},
  {temp:'室温',specimen:'ガーネット',locator:'Table 1.1, Ref. 6'},
  {temp:'室温'},{}, {method:'第一原理計算'}
 ]
 const blank={method:null,field:null,specimen:null,temp:null,growth:null,approx:false,conversion:null,raw:null,compositionApprox:false}
 for(const r of records){
  const meta=r.ref===2&&r.type===exp?{specimen:'単結晶'}:r.ref===3&&r.type===exp?{temp:0,method:'約 0 K の集録値'}:r.ref===3&&r.type!==dft?{method:'SD–MD'}:metadata[r.ref-1]
  Object.assign(r,blank,{locator:sources[r.ref-1][0]},meta)
  if(r.condition.includes('(3/2)'))Object.assign(r,{raw:Math.round(r.l100*1.5),conversion:'(3/2)λ₁₀₀ × 2/3'})
 }
 let ref
 function cite(title,url){ref=sources.push([title,url])}
 function add(formula,l100,l111,condition,locator,opts={}){
  records.push({...blank,ref,formula,l100,l111,condition,locator,type:exp,family:bcc,
   b1:null,b2:null,c11:null,c12:null,c44:null,diff:null,...opts})
 }
 const binary=(e,x)=>'Fe'+Number((100-x).toFixed(4))+e+x
 function converted(x,raw,e,condition,fig,opts){
  add(binary(e,x),Math.round(2*raw/3),null,condition,fig,{approx:true,compositionApprox:true,raw,conversion:'(3/2)λ₁₀₀ × 2/3',specimen:'単結晶',...opts})
 }
 cite('A. M. Balagurov & I. S. Golovin, Phys. Usp. 64, 702 (2021), Fig. 1 (Summers et al.).','https://doi.org/10.3367/UFNe.2020.11.038886')
 for(const [e,quench,pairs] of [
  ['Ga',false,[[3.9,58],[5.9,79],[8.6,120],[13.5,226],[17.6,320],[18.2,338],[18.4,258],[18.8,272],[20.1,297],[20.6,281],[21.4,223],[22.2,283],[23.1,235],[24.4,306],[27.4,308],[28.1,384],[29,377],[29.7,352],[31.4,134],[35.2,123]]],
  ['Ga',true,[[13.2,234],[17.8,334],[18.7,346],[19,361],[19.6,372],[20.2,352],[20.7,393],[21,336],[21.6,304],[23.1,257],[26.6,347],[27.3,416],[28.5,436],[31.5,313],[35.4,231],[35.5,182]]],
  ['Al',true,[[5.7,39],[11.6,84],[15.9,130],[18.8,143],[21.8,109],[27,84],[29,25]]],
  ['Al',false,[[5.7,43],[11.6,87],[15.9,134],[18.8,118],[21.8,113],[26.9,41],[29,8]]]
 ])for(const [x,y] of pairs)converted(x,y,e,quench?'1000 °C・4 h 後に水焼入れ':'炉冷 10 °C/min','Fig. 1, p. 704')
 cite('Y. Zhang, H. Wang & R. Wu, Phys. Rev. B 86, 224410 (2012), Figs. 2–3.','https://doi.org/10.1103/PhysRevB.86.224410')
 for(const [e,refText,pairs] of [
  ['Al','Hall (1959), Ref. 19',[[6.25,-11,true],[11,-8],[15.5,-2],[19,3],[22,25],[25,30]]],
  ['Ga','Clark et al. (2003), Ref. 20',[[8.5,-18],[13.2,-16,true],[20.9,28]]]
 ])for(const [x,l,exact] of pairs)add(binary(e,x),null,l,refText,exact?'p. 3 本文':'Fig. 2',{approx:!exact,compositionApprox:!exact,temp:'室温'})
 for(const [e,pairs] of [
  ['Al',[[1.85,5.6,-1.95,118],[6.25,-7.8,2.66,114],[8.33,-6.3,2.38,121],[12.5,-9.8,3.58,119],[18.75,15.7,-6.01,129],[25,33.8,-14.13,139]]],
  ['Ga',[[1.85,5.3,-1.87,120],[6.25,-22,null,118],[8.33,-12.6,4.70,126],[12.5,13.9,-5.23,126],[18.75,22.9,-8.95,131]]]
 ])for(const [x,l,b2,c44] of pairs)add(binary(e,x),null,l,b2==null?'図間の換算不一致のため B₂ 保留':'体積最適化',e==='Al'&&x===6.25?'p. 3 本文':'Figs. 2–3',{type:dft,method:'GGA・スーパーセル',b2,c44,approx:!(e==='Al'&&x===6.25)})
 for(const [condition,l] of [['実験格子定数 2.889 Å',-6.8],['実験格子からさらに 0.5% 圧縮',-12.5]])
  add('Fe87.5Ga12.5',null,l,condition,'p. 3 本文',{type:dft,method:'GGA・スーパーセル'})
 cite('M. A. Zagrebin et al. (2022), arXiv:2202.00978, Fig. 4.','https://arxiv.org/abs/2202.00978')
 for(const [phase,pairs] of [
  ['A2',[[10,14],[15,23],[18,26],[20,30],[24,35],[25,38]]],
  ['B2',[[5,11],[10,53],[15,57],[18,67],[20,63],[24,54],[25,53]]],
  ['D0₃',[[5,7],[10,59],[15,20],[18,3],[20,-19],[24,-82],[25,-77]]],
  [null,[[6.7,38],[13.4,75],[13.8,94],[14.1,75],[16.6,119],[17.2,121],[18.5,123],[19.5,116],[20.2,105],[21.4,98],[21.8,105],[22.5,91]]]
 ])for(const [x,l] of pairs)add(binary('Al',x),l,null,phase||'Restorff et al.（四角印）','Fig. 4, λ₀₀₁',{type:phase?dft:exp,method:phase?'KKR–CPA':null,approx:true,compositionApprox:!phase})
 cite('Y. Nishizawa et al., 応用物理学会 25p-F408-7 (2022), Fig. 2.','https://www.jstage.jst.go.jp/article/jsapmeeting/2022.1/0/2022.1_2600/_article/-char/ja')
 for(const [nominal,speed,pairs] of [
  [15,5,[[15.3,220],[15.5,255],[15.9,260],[15.9,240],[16.3,270]]],
  [15,2,[[14.2,188],[14.6,218],[14.8,230],[15.2,238],[16.9,278]]],
  [13,5,[[12.7,216],[13.8,234],[13.5,191],[13.5,211],[14,194]]],
  [13,2,[[12.1,175],[12.3,180],[12.5,186],[14.1,225]]]
 ])for(const [x,y] of pairs)converted(x,y,'Ga','縦型ブリッジマン・仕込み Ga '+nominal+' at.%・'+speed+' mm/h・育成まま','Fig. 2',{field:'2 kOe',method:'ひずみゲージ',specimen:'単結晶 (100) 8×8×1 mm'})
 cite('K. Serizawa et al., J. Magn. Soc. Jpn. 43, 50 (2019), Figs. 8–9 and text.','https://www.jstage.jst.go.jp/article/msjmag/43/3/43_1905R003/_article')
 for(const [f,a,b,sub] of [['Fe70Co30',234,-5,'MgO(001)'],['Fe50Co50',274,78,'MgO(001)'],['Fe50Co50',236,97,'MgO(111) 上の (211) 双結晶']])
  add(f,a,b,sub,'Figs. 8–9 本文',{...film,growth:'300 °C',specimen:'薄膜 100 nm'})
 cite('M. Ohtake et al., 日本磁気学会 26aE-2 (2019).','https://www.magnetics.jp/kouenkai/2019/doc/program/26E.pdf#page=2')
 for(const [growth,a,b] of [['室温',261,-16],['600 °C',299,117]])add('Fe50Co50',a,b,'VN(001)','26aE-2 本文',{...film,growth,specimen:'薄膜 100 nm'})
 cite('T. Kawai et al., 日本磁気学会 11aB-4 (2015).','https://www.magnetics.jp/kouenkai/2015/doc/program/11B.pdf#page=4')
 for(const [x,a,b] of [[10,33,-18],[20,56,-4]])add(binary('Al',x),a,b,'MgO(001)','11aB-4 本文',{...film,growth:'300 °C',specimen:'薄膜 200 nm'})
 cite('日本磁気学会 06aC-8 (2022), γ′-Fe₄N.','https://www.magnetics.jp/kouenkai/2022/doc/program/08ALL.pdf#page=2')
 for(const [s,a,b] of [['001',-40,80],['110',-80,220]])add('Fe4N',a,b,'γ′・MgO('+s+')','06aC-8 本文',{...film,growth:'400 °C',specimen:'薄膜 40 nm',family:'逆ペロブスカイト'})
 cite('T. Ohtani et al., J. Magn. Soc. Jpn. 37, 210 (2013).','https://www.jstage.jst.go.jp/article/msjmag/37/3-2/37_1303R022/_article')
 for(const [nm,a] of [[40,-34],[100,-33],[500,-39]])add('Ni',a,null,'Ni(001)/Cu/MgO','λ₁₀₀ 膜厚依存',{...film,field:'1 kOe',family:fcc,specimen:'薄膜 '+nm+' nm'})
 cite('T. Kawai et al., J. Magn. Soc. Jpn. 42 (2018), Fig. 12.','https://www.jstage.jst.go.jp/article/msjmag/42/3/42_1805R002/_article')
 for(const [nm,a,b] of [[40,88,-47],[100,94,-38],[200,90,-40]])add('Co',a,b,'fcc Co(001)','Fig. 12',{...film,approx:true,family:fcc,specimen:'薄膜 '+nm+' nm'})
 cite('K. P. Belov et al., Sov. Phys. Usp. 26, 518 (1983), Tables IV–VI.','https://doi.org/10.1070/PU1983v026n06ABEH004435')
 for(const [temp,tab,rows] of [
  [300,'IV',[['SmFe2',null,-2300],['TbFe2',null,2500],['DyFe2',0,null],['HoFe2',-67,200],['ErFe2',null,-280],['TmFe2',null,-210]]],
  [4.2,'IV',[['TbFe2',null,4400],['DyFe2',-160,null],['HoFe2',-745,776],['ErFe2',null,-1850],['TmFe2',null,-3620]]],
  [4.2,'V',[['NdAl2',-1000,null],['TbAl2',null,3000],['DyAl2',-2500,null],['TbMn2',null,2900],['TbNi2',null,1600],['DyNi2',-1300,null],['HoNi2',-1000,null],['TbCo2',null,4500],['DyCo2',-2000,null],['HoCo2',-2200,260],['ErCo2',null,-2500]]],
  [4.2,'VI',[['Ho3Fe5O12',-665,-632],['Tb3Fe5O12',1270,2460]]],
  [78,'VI',[['Tb3Fe5O12',67,560]]]
 ])for(const [formula,a,b] of rows)add(formula,a,b,'集録値','Table '+tab,{temp,family:tab==='VI'?gt:lf})
 cite('E. Gratz et al., J. Phys.: Condens. Matter 6 (1994), RCo₂.','https://doi.org/10.1088/0953-8984/6/33/017')
 for(const [f,a,b] of [['PrCo2',-3400,null],['SmCo2',null,-4600],['NdCo2',-4000,null]])add(f,a,b,'自発格子ひずみから換算','4 K, RCo₂',{family:lf,temp:4,method:'粉末 X 線回折',specimen:'粉末',spontaneous:true})
 cite('C. P. Khattak & F. F. Y. Wang, Perovskites and Garnets (1979), Table 29.14, p. 581.','https://doi.org/10.1016/S0168-1273(79)03012-9')
 for(const [temp,rows] of [
  [78,[['Y',-1,-3.6],['Eu',86,9.7],['Ho',-82.2,-56.3],['Er',10.7,-19.4],['Tm',25,-31.2],['Yb',18.3,-14.4]]],
  [100,[['Sm',159,183]]],
  [200,[['Y',-1.1,-3.9],['Sm',49,-28.1],['Eu',51,5.3],['Dy',-46.6,-21.5],['Ho',-10.6,-7.4],['Er',4.1,-8.8],['Tm',4.9,-11.3],['Yb',5,-7.1]]],
  [4,[['Eu',110,20],['Er',420,-300],['Yb',49,-27]]],
  [375,[['Eu',11,null]]]
 ])for(const [r,a,b] of rows)add(r+'3Fe5O12',a,b,temp===200?'表記 200 K・Iida 原著 196 K':'集録値','Table 29.14',{temp,family:gt})
}
