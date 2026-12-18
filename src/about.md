---
title: データの使い方と出典
description: 収録した無機結晶の弾性データの出典、物理量の定義、クラスタリングと類似度の計算、CSV列の説明。
---
# データの使い方と出典

[材料検索](/#database)では、無機結晶の体積弾性率やせん断弾性率を比較できます。収録した値は第一原理計算の結果です。温度、組織、欠陥などの影響を含む実試料の測定値と区別してご利用ください。

## 材料の探し方 {#guide}

1. 検索欄に `Fe` と入力すると鉄を含む材料を、`Fe Si` では両元素を含む材料を表示します。組成式はデータにある順序で、例えば `SiC` と入力します。同じ組成でも結晶構造が異なる場合があるため、材料 ID と空間群番号をご確認ください。
2. 横軸と縦軸を選びます。散布図の点を押すか一覧で材料を選ぶと、数値と特性の近い材料を確認できます。点が重なる場合は一覧から選べます。
3. 「検索結果をCSVで保存」で、表示中のページに限らず、条件に合う全件を現在の並び順で取得できます。UTF-8（BOM 付き）です。

[全件のCSVをダウンロード](/data/elastic.csv) · [全件のJSONを取得](/data/elastic.json)

## 物理量と単位 {#fields}

| CSVの列 | 意味 |
| --- | --- |
| material_id, formula | Materials Project の材料 ID と組成式 |
| space_group, crystal_system_ja | 空間群番号と、番号から求めた結晶系 |
| nsites, cell_volume_A3 | 計算セルの原子数と体積（Å³） |
| volume_per_atom_A3 | セルの体積を原子数で割った値（Å³/原子） |
| K_VRH_GPa, G_VRH_GPa | 多結晶の体積弾性率 K、せん断弾性率 G の Voigt–Reuss–Hill 平均（GPa） |
| K_Voigt_GPa, K_Reuss_GPa, G_Voigt_GPa, G_Reuss_GPa | Voigt 平均と Reuss 平均（GPa） |
| poisson_ratio, elastic_anisotropy | ポアソン比 ν、弾性異方性指数 Aᵁ（いずれも無次元） |
| young_modulus_derived_GPa | 等方性を仮定し E = 9KG / (3K + G) から求めたヤング率（GPa） |
| bussei_kmeans_cluster | 本サイトの機械学習による分類（A〜D） |
| method, source_doi, source_version_doi | 計算手法、原データと配布版の DOI |

体積弾性率は体積の変化に対する抵抗、せん断弾性率はせん断変形に対する抵抗を表します。画面では値を丸めています。解析には CSV または JSON をお使いください。

## 機械学習と類似度 {#model}

弾性率が近くても結晶の異方性が異なる場合があります。ここでは K、G、原子あたりの体積 V、弾性異方性指数 Aᵁ の4量を使います。K と G は GPa、V は Å³/原子で表した数値です。

- ln K、ln G、ln V、ln(1 + Aᵁ) をデータ全体で平均 0、分散 1 に標準化します。平均と母標準偏差は JSON の mean と std に同じ順序で収録しています。
- 教師なし学習の k-means 法で4群に分け、初期値を変えた8回のうち群内平方和が最小の結果を採用しました。A〜D は中心の ln K が小さい順です。群数は見比べやすさを考慮して選びました。
- 選択した材料との距離は、上記4変数の標準化後のユークリッド距離です。全収録材料から自分自身を除き、距離の小さい順に5件を示します。検索条件やグラフの軸を変えても分類と距離の定義は同じです。

分類はこのデータ内の傾向を示します。化学的な類似性、相の安定性、用途に対する適合性は別途検討してください。機械学習で物性値を補完した行はありません。

## 出典と利用条件 {#rights}

- M. de Jong et al., [Charting the complete elastic properties of inorganic crystalline compounds](https://doi.org/10.1038/sdata.2015.9), Scientific Data **2**, 150009 (2015).
- [原データ（Dryad）](https://doi.org/10.5061/dryad.h505v) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
- [配布版（Figshare v2）](https://doi.org/10.6084/m9.figshare.7108787.v2) · [matminer の項目説明](https://hackingmaterials.lbl.gov/matminer/dataset_summary.html#elastic-tensor-2015)

本サイトでは配布版の 1,181 件から組成、構造に関する基本情報と弾性特性を抽出し、結晶系、原子あたりの体積、ヤング率、クラスタを追加しました。弾性テンソル全成分や構造ファイルは配布元から取得できます。研究成果に利用する際は原論文と原データを引用してください。フッターの著作権表示は本サイト独自の文章とデザインに関するものです。

[データ取得・解析コード](https://github.com/rd070672/ai.bussei) · [運営者](https://bussei.jp/about) · [訂正・お問い合わせ](https://bussei.jp/contact)
