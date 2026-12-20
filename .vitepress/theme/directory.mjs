export const benchmarks=[
 ['benchmark','材料データの機械学習評価','回帰の予測誤差と次元削減による近傍の保存率'],
 ['mlip','機械学習ポテンシャルの比較','Matbench Discovery の結晶安定性とエネルギー誤差'],
 ['generation','結晶構造生成AIの比較','MatterGen などの安定性・新規性を比較']
]
export const sections=[
 ['磁性・電気伝導',[
  ['magnetostriction','磁歪・磁気弾性定数','方向別磁歪・磁気弾性・弾性定数と磁化を文献ごとに比較','磁歪定数 磁気ひずみ λ100 λ111 B1 B2 FeCo FeGa Bruno SOC 磁化 テンソル 弾性定数'],
  ['supercon','超伝導体の転移温度','組成から求めた特徴量と転移温度の相関を比較','超伝導 Tc SuperCon2 matminer 相関係数 銅酸化物 Cu系 鉄系 Fe系 水素系 水素化物'],
  ['core','軟磁性材料の鉄損とB–H曲線','MagNet 15材種の実測値と鉄損予測','磁心 コア 損失'],
  ['ribbons','軟磁性薄帯の周波数特性','複素透磁率と磁気損失の比較','磁心'],
  ['coatings','軟磁性複合材料の界面と鉄損','非晶質材料の酸化物被覆による透磁率と損失の変化','磁心'],
  ['composites','Fe/MgO 圧粉磁心の保磁力','274件の実測値と機械学習による予測','鉄 粉末'],
  ['magnets','永久磁石の候補探索','磁気分極・結晶磁気異方性と相安定性','磁化'],
  ['heusler','ホイスラー合金の磁性','価電子数と磁気モーメントの関係','Heusler'],
  ['transport','磁気抵抗とホール効果','磁場掃引・2キャリアモデル・角度解析','輸送 抵抗率']
 ]],
 ['合金・状態図',[
  ['phase','二元系状態図','1,233系の相境界と不変反応','相図 CALPHAD'],
  ['glass','三元合金の非晶質形成','作製法別の実験結果と近傍組成からの推定','アモルファス 金属ガラス'],
  ['glassmd','金属ガラスの局所構造','三次元原子配置と動径分布関数','アモルファス 非晶質 MD']
 ]],
 ['層状物質',[
  ['layered','二次元材料の探索','単層の結合・形成・剥離エネルギーと電子・磁気特性','MC2D Materials Cloud JARVIS 2D 二次元材料 バンドギャップ 磁気モーメント'],
  ['delafossite','デラフォサイト型酸化物の探索','3R・2H型の金属–酸素間距離とバンドギャップ','delafossite デラフォサイト構造 ABO2 CuAlO2 PdCoO2 JARVIS 形成エネルギー 積層 格子定数 磁気モーメント'],
  ['max-phase','MAX相の探索','211・312・413型の炭化物・窒化物の格子定数と弾性率','MAX phases Ti2AlC Ti3SiC2 Ti3AlC2 Ti4AlN3 JARVIS 形成エネルギー 密度 磁気モーメント'],
  ['mxene','MXeneの探索','表面終端と積層・吸着位置による膜厚とバンドギャップの違い','マキシン MXgap Ti3C2Tx Ti3C2O2 炭化物 窒化物 PBE PBE0'],
  ['tmd','遷移金属ダイカルコゲナイドの探索','単層・バルクの配位とバンドギャップ・剥離エネルギー','TMD TMDC dichalcogenide ジカルコゲナイド MoS2 WS2 MoSe2 WSe2 1H 1T 2H 3R JARVIS'],
  ['ruddlesden-popper','Ruddlesden–Popper相の探索','層状ペロブスカイトの層数と酸素八面体のひずみ','Ruddlesden-Popper RP相 ラドルスデン ポッパー Sr2TiO4 Sr2RuO4 Sr3Ti2O7 La2CuO4 JARVIS バンドギャップ']
 ]],
 ['機械特性',[
  ['steel','鋼の強度と延性','合金組成と引張強さ・伸びの関係','鉄鋼 UTS'],
  ['process','鋼の加工・熱処理と機械特性','試験条件・強度・熱処理履歴と原論文','鉄鋼 引張強さ'],
  ['elastic','無機結晶の弾性特性','第一原理計算による弾性率と類似材料の検索','DFT 体積弾性率 ヤング率']
 ]],
 ['分光・熱電・誘電特性',[
  ['xafs','実測XAFSスペクトル','Ti・S・Fe K端の重ね描きと次元削減','XANES X線吸収分光 チタン 硫黄 鉄'],
  ['xanes','Fe・Mn K端のXANES','標準試料のスペクトル比較・主成分分析・線形結合','XAFS X線吸収分光'],
  ['thermoelectric','熱電材料の性能指数','温度別の zT と出力因子','ゼーベック'],
  ['dielectric','無機結晶の誘電特性','比誘電率の電子成分とイオン成分','誘電体']
 ]],
 ['論文・研究動向',[
  ['papers','arXiv 論文マップ','直近6か月の分布、テーマの将来性、材料と物性の知識グラフ','プレプリント 未開拓領域 cond-mat'],
  ['trends','研究動向と分野のつながり','10年間の投稿数と新しい研究テーマ','arXiv']
 ]]
]
export const examples=[
 ['compare','モデルの自動比較','6手法の予測誤差を比べる','steel'],
 ['glass','非晶質形成予測','三元組成図で実測と推定を見比べる','glass'],
 ['bayes','単目的ベイズ最適化','最良値に到達するまでの試行数を比較する','steel'],
 ['pareto','多目的ベイズ最適化','二つの目的からパレートフロントを探す','composites']
]
export function filterDirectory(field,search){
 const normalize=s=>s.normalize('NFKC').toLowerCase()
 const words=normalize(search).trim().split(/\s+/)
 return sections.filter(([name])=>!field||name===field).map(([name,rows])=>[name,rows.filter(row=>{
  const text=normalize(name+' '+row.join(' '))
  return words.every(w=>text.includes(w))
 })]).filter(([,rows])=>rows.length)
}
export function category(key){
 return sections.find(([,rows])=>rows.some(([name])=>name===key))?.[0]
}

const catalogEntry=key=>sections.flatMap(([,rows])=>rows).find(r=>r[0]===key)
export const discovery=[
 catalogEntry('magnets'),
 ['properties','物性別の相関と候補探索','10物性の特徴量・機械学習・パレート比較'],
 ['inverse','多目的最適化と逆設計','複数の目標物性から合金組成の候補を探す']
]
export const analyses=[
 ['組成・物性',[
  ['descriptors','材料記述子の生成','組成式を原子半径差・電気陰性度差・VECなどの数値に変換'],
  ['magnetostriction?view=predict','磁歪定数の予測','試料形態・測定法を指定し、組成から方向別の磁歪を推定'],
  ['ml','回帰と次元削減','収録データから物性を予測し、似た試料を地図で比較'],
  ['local','手元のCSVを解析','表を読み込み、説明変数と目的変数を選んで解析']
 ]],
 ['画像・スペクトル',[
  ['micrographs','材料組織・磁区画像の解析','粒径分布、面積率、磁区幅、反転領域を画像から測定'],
  catalogEntry('xanes'),['ml?data=xafs&method=pca','XAFSの主成分分析','吸収端を選んでスペクトル形状の近い試料を比較']
 ]],
 ['論文・研究動向',[
  ['papers?view=outlook','研究テーマの将来性分析','論文の構成比と次期の試算を過去の予測誤差と比較'],
  ['papers?view=graph','材料と物性の知識グラフ','材料と物性・現象を結ぶ論文を調べる'],
  ['papers?view=gaps','未開拓領域の探索','共起の少ないテーマを抽出し、関連する論文の組を探す']
 ]]
]
export const projects=analyses.flatMap(([,items])=>items)
export function parentPage(key){
 if(discovery.some(([k])=>k===key))return ['discovery','物質探索',discovery]
 if(benchmarks.some(([k])=>k===key))return ['benchmarks','ベンチマーク',benchmarks]
 if(category(key))return ['catalog','データベース',[]]
 return ['research','解析',projects]
}
export function analysisLink(key){
 if(key==='delafossite')return ['/delafossite','A・Bサイトと積層型で比較する']
 if(key==='max-phase')return ['/max-phase','M・A・Xサイトと層数で比較する']
 if(key==='mxene')return ['/mxene','終端基・吸着位置で比較する']
 if(key==='tmd')return ['/tmd','単層とバルクを切り替える']
 if(key==='ruddlesden-popper')return ['/ruddlesden-popper','層数・A・Bサイトで比較する']
 if(key==='layered')return ['/layered','剥離エネルギー・物性で絞り込む']
 if(key==='magnetostriction')return ['/magnetostriction?view=predict','測定条件を選んで磁歪を予測']
 const predict=['steel','process','core','composites','supercon','magnets','heusler','elastic','dielectric','thermoelectric','ribbons','transport'].includes(key)
 return ['/ml?data='+key+'&method='+(predict?'rf':'pca'),predict?'物性の予測と要因分析（回帰・SHAP）':'似たデータを探す（主成分分析）']
}
