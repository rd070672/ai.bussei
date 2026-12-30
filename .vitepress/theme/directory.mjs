export const benchmarks=[
 ['benchmark','材料データの機械学習評価','回帰の予測誤差と次元削減による近傍の保存率'],
 ['mlip','機械学習ポテンシャルの比較','Matbench Discovery の結晶安定性とエネルギー誤差'],
 ['generation','結晶構造生成AIの比較','MatterGen などの安定性・新規性を比較']
]
export const sections=[
 ['電子・熱材料',[
  ['supercon','超伝導体の転移温度','組成から求めた特徴量と転移温度の相関を比較','超伝導 Tc SuperCon2 matminer 相関係数 銅酸化物 Cu系 鉄系 Fe系 水素系 水素化物'],
  ['thermoelectric','熱電材料の性能指数','温度別の zT と出力因子','ゼーベック'],
  ['dielectric','無機結晶の誘電特性','比誘電率の電子成分とイオン成分','誘電体 Materials Project'],
  ['piezo','無機結晶の圧電特性','圧電応力定数の最大値と結晶構造','圧電体 Materials Project']
 ]],
 ['磁性材料',[
  ['magnetostriction','磁歪・磁気弾性定数','方向別磁歪・磁気弾性・弾性定数と磁化を文献ごとに比較','磁歪定数 磁気ひずみ λ100 λ111 B1 B2 FeCo FeGa Bruno SOC 磁化 テンソル 弾性定数'],
  ['magnetic-order','二元化合物の磁気秩序','磁気秩序と式単位あたりの磁気モーメント','強磁性 反強磁性 フェリ磁性 Materials Project'],
  ['magnets','永久磁石の候補探索','磁気分極・結晶磁気異方性と相安定性','磁化'],
  ['heusler','ホイスラー合金の磁性','価電子数と磁気モーメントの関係','Heusler'],
  ['core','軟磁性材料の鉄損とB–H曲線','MagNet 15材種の実測値と鉄損予測','磁心 コア 損失'],
  ['ribbons','軟磁性薄帯の周波数特性','複素透磁率と磁気損失の比較','磁心'],
  ['coatings','軟磁性複合材料の界面と鉄損','非晶質材料の酸化物被覆による透磁率と損失の変化','磁心'],
  ['composites','Fe/MgO 圧粉磁心の保磁力','274件の実測値と機械学習による予測','鉄 粉末'],
  ['transport','磁気抵抗とホール効果','磁場掃引・2キャリアモデル・角度解析','輸送 抵抗率']
 ]],
 ['構造材料・合金',[
  ['steel','鋼の強度と延性','合金組成と引張強さ・伸びの関係','鉄鋼 UTS'],
  ['process','鋼の加工・熱処理と機械特性','試験条件・強度・熱処理履歴と原論文','鉄鋼 引張強さ'],
  ['elastic','無機結晶の弾性特性','第一原理計算による弾性率と類似材料の検索','DFT 体積弾性率 ヤング率'],
  ['glass','三元合金の非晶質形成','作製法別の実験結果と近傍組成からの推定','アモルファス 金属ガラス'],
  ['glassmd','金属ガラスの局所構造','三次元原子配置と動径分布関数','アモルファス 非晶質 MD']
 ]],
 ['層状材料',[
  ['layered','二次元材料の探索','単層の結合・形成・剥離エネルギーと電子・磁気特性','MC2D Materials Cloud JARVIS 2D 二次元材料 バンドギャップ 磁気モーメント'],
  ['delafossite','デラフォサイト型酸化物の探索','3R・2H型の金属–酸素間距離とバンドギャップ','delafossite デラフォサイト構造 ABO2 CuAlO2 PdCoO2 JARVIS 形成エネルギー 積層 格子定数 磁気モーメント'],
  ['max-phase','MAX相の探索','211・312・413型の炭化物・窒化物の格子定数と弾性率','MAX phases Ti2AlC Ti3SiC2 Ti3AlC2 Ti4AlN3 JARVIS 形成エネルギー 密度 磁気モーメント'],
  ['mxene','MXeneの探索','表面終端・積層とシート厚・バンドギャップ','マキシン MXgap Ti3C2Tx Ti3C2O2 炭化物 窒化物 PBE PBE0'],
  ['tmd','遷移金属ダイカルコゲナイドの探索','単層・バルクの配位とバンドギャップ・剥離エネルギー','TMD TMDC dichalcogenide ジカルコゲナイド MoS2 WS2 MoSe2 WSe2 1H 1T 2H 3R JARVIS'],
  ['ruddlesden-popper','Ruddlesden–Popper相の探索','層状ペロブスカイトの層数と酸素八面体のひずみ','Ruddlesden-Popper RP相 ラドルスデン ポッパー Sr2TiO4 Sr2RuO4 Sr3Ti2O7 La2CuO4 JARVIS バンドギャップ']
 ]],
 ['熱力学・相平衡',[
  ['phase','二元系状態図の比較','1,233系の相境界と不変反応を熱力学評価別に重ね描き','CALPHAD 相図 TDB SGTE'],
  ['stability','0 Kの相安定性','3,723系の形成エネルギーと凸包から安定相を調べる','第一原理計算 DFT JARVIS Materials Project 相図 Convex Hull'],
  ['equilibrium','有限温度の相平衡','温度と組成から平衡相・相分率・Gibbsエネルギーを確認','相図 CALPHAD TDB pycalphad Al Zn Mg Cu Fe Au Sn Pb']
 ]],
 ['分光・実験データ',[
  ['xafs','実測XAFSスペクトル','Ti・S・Fe K端の重ね描きと次元削減','XANES X線吸収分光 チタン 硫黄 鉄'],
  ['xanes','実測XANESの比較・解析','18元素のK端・L₃端と手元のCSVを比較。一次微分・線形結合・残差・主成分分析','XAFS X線吸収分光 Ti V Cr Mn Fe Co Ni Cu Zn Zr Nb Mo Cd Sn Ce W Pt Au 標準試料']
 ]]
]
export const papers=[
  ['papers','arXiv 論文マップ','直近6か月の分布、テーマの将来性、材料と物性の知識グラフ','プレプリント 未開拓領域 cond-mat'],
  ['trends','研究動向と分野のつながり','10年間の投稿数と新しい研究テーマ','arXiv']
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
  const en=globalThis.busseiEnglish
    const labels=en?[name,...row].map(en).join(' '):''
    const text=normalize(name+' '+row.join(' ')+' '+labels)
  return words.every(w=>text.includes(w))
 })]).filter(([,rows])=>rows.length)
}
export function category(key){
 return sections.find(([,rows])=>rows.some(([name])=>name===key))?.[0]
}

export const preprocessing=[
 ['local','データの前処理','収録データやCSVから行・列を選び、欠損値や外れ値を確認'],
 ['descriptors','材料記述子の生成','組成式から基本指標やMagpieの特徴量を生成']
]
export const learning=[
 ['crystal-prediction','結晶構造からの物性予測','生成 AI の構造を使い、3 種類のモデルで 8 物性を比較'],
 ['ml','回帰・SHAPと次元削減','物性を予測し、影響の大きい特徴量や似た試料を調べる'],
 ['properties','物性別の相関と候補探索','10物性から選び、特徴量と物性の関係を比較'],
 ['inverse','多目的最適化と逆設計','複数の目標物性から合金組成の候補を探す'],
 ['pilot','機械学習の解析例','手法の比較やベイズ最適化を計算例から学ぶ']
]
export function parentPage(key){
 if(benchmarks.some(([k])=>k===key))return ['benchmarks','ベンチマーク',benchmarks]
 if(category(key))return ['catalog','データベース',[]]
 if(papers.some(([k])=>k===key))return ['papers','論文・研究動向',papers]
 if(preprocessing.some(([k])=>k===key))return ['preprocessing','前処理',preprocessing]
 return ['research','機械学習',learning]
}
export function analysisLink(key){
 if(key==='elastic'||key==='dielectric')return ['/'+key,'出典を選んで比較する']
 if(key==='phase')return ['/phase','相境界を比較する']
 if(key==='stability')return ['/stability','凸包を描く']
 if(key==='equilibrium')return ['/equilibrium','相分率を調べる']
 if(key==='xanes')return ['/xanes','吸収端を選んで比較する']
 if(key==='xafs')return ['/ml?data=xafs&method=pca','スペクトルを主成分分析する']
 if(key==='delafossite')return ['/delafossite','A・Bサイトと積層型で比較する']
 if(key==='max-phase')return ['/max-phase','M・A・Xサイトと層数で比較する']
 if(key==='mxene')return ['/mxene','終端基・吸着位置で比較する']
 if(key==='tmd')return ['/tmd','単層とバルクを切り替える']
 if(key==='ruddlesden-popper')return ['/ruddlesden-popper','層数・A・Bサイトで比較する']
 if(key==='layered')return ['/layered','剥離エネルギー・物性で絞り込む']
 if(key==='magnetostriction')return ['/magnetostriction?view=predict','測定条件を選んで磁歪を予測']
 const predict=['piezo','magnetic-order','steel','process','core','composites','supercon','magnets','heusler','elastic','dielectric','thermoelectric','ribbons','transport'].includes(key)
 return ['/ml?data='+key+'&method='+(predict?'rf':'pca'),predict?'物性の予測と要因分析（回帰・SHAP）':'似たデータを探す（主成分分析）']
}
