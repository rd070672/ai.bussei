---
title: 材料データの機械学習を検証する
description: 物性の予測精度と、PCA・UMAP・t-SNEで近い試料がどの程度近くに残るかを比較します。
---

# 材料データの機械学習を検証する

<SurrogateNote/>

2026-12-19 集計　｜　[試行別の結果をCSVで保存](/ml-trials.csv)　｜　[自分のデータで試す](/ml)　｜　[4つの解析例](/pilot)

同じ材料で測定条件を変える場合と、初めて使う材料に予測を適用する場合では、評価の方法が異なります。ここでは、説明変数や評価用の試料を変えたとき、予測の誤差がどれだけ変わるかを調べました。表のデータ名から解析画面を開けます。

## 条件を変えるとどうなるか

共通の5通りのシード値、木の最大深さ8で比較しました。R² は5回の中央値です。解析画面の「条件を変えて再計算」で標準条件と変更後を切り替えられます。

| データ | 変更内容 | 標準 R² | 変更後 R² | 変更後の範囲 |
|---|---|---:|---:|---:|
| [磁心の鉄損](/ml?data=core&method=rf) <sup><a href="#cite-core">[1]</a></sup> | 未知の材種を評価 | 0.851 | 0.716 | 0.50 〜 0.89 |
| [鋼の組成と引張強さ（論文）](/ml?data=process&method=rf) <sup><a href="#cite-process">[2]</a></sup> | 試験温度の区分を追加 | 0.325 | 0.351 | 0.14 〜 0.46 |
| [比誘電率](/ml?data=dielectric&method=rf) <sup><a href="#cite-dielectric">[3]</a></sup> | 結晶系と元素の有無を追加 | -0.089 | -0.023 | -0.08 〜 0.20 |
| [金属ガラスの局所構造](/ml?data=glassmd&method=rf) <sup><a href="#cite-glassmd">[4]</a></sup> | 配位数を除き、同じ冷却・焼鈍条件をまとめる | 0.765 | 0.643 | -0.27 〜 0.88 |
| [EuIn₂As₂ の抵抗率](/ml?data=transport&method=rf) <sup><a href="#cite-transport">[5]</a></sup> | 未学習の温度で評価 | 0.989 | 0.939 | -1.73 〜 0.94 |
| [二元系状態図の不変反応](/ml?data=phase&method=rf) <sup><a href="#cite-phase">[6]</a></sup> | 合金系の元素を追加 | 0.111 | 0.189 | 0.17 〜 0.21 |

磁心の鉄損では材種を、磁気輸送では整数に丸めた測定温度をグループとして分け、未学習のグループを評価します。金属ガラスは平均配位数を入力から外し、同じ冷却・焼鈍条件をまとめています。後者は2条件を同時に変更したため、個別の効果は切り分けられません。

鋼の試験温度は0°C未満、0〜40°C、40°C超〜400°C、400°C超〜800°C、800°C超、不明の6区分です。RT・ambient・room temperature は0〜40°Cに分類しました。誘電率には結晶系と14元素、相図には12元素の有無を加えました。各列名はCSVを参照してください。

## ランダムフォレストとSHAP

1行は1測定、試料状態、構造、論文などに対応します。標準設定で深さ8と5を比較しました。範囲と平均絶対誤差（MAE）は深さ8の値です。最後の列は学習データの平均値で予測する場合よりMAEが小さかった回数です。

| データ | 使用行数 | R² 深さ8 | R² の範囲 | R² 深さ5 | MAE | 平均値より良好 |
|---|---:|---:|---:|---:|---:|---:|
| [鋼の引張強さ](/ml?data=steel&method=rf) <sup><a href="#cite-steel">[7]</a></sup> | 312 | 0.876 | 0.85 〜 0.89 | 0.851 | 91.25 | 5/5 |
| [Fe/MgO の保磁力](/ml?data=composites&method=rf) <sup><a href="#cite-composites">[8]</a></sup> | 274 | 0.785 | 0.75 〜 0.81 | 0.772 | 32.81 | 5/5 |
| [磁心の鉄損](/ml?data=core&method=rf) <sup><a href="#cite-core">[1]</a></sup> | 5,000 | 0.851 | 0.80 〜 0.88 | 0.816 | 73.08 | 5/5 |
| [永久磁石の磁気分極](/ml?data=magnets&method=rf) <sup><a href="#cite-magnets">[9]</a></sup> | 2,461 | 0.634 | 0.58 〜 0.72 | 0.624 | 0.3015 | 5/5 |
| [ホイスラー合金の磁気モーメント](/ml?data=heusler&method=rf) <sup><a href="#cite-heusler">[10]</a></sup> | 1,081 | 0.372 | 0.23 〜 0.42 | 0.379 | 1.05 | 5/5 |
| [軟磁性薄帯の透磁率](/ml?data=ribbons&method=rf) <sup><a href="#cite-ribbons">[11]</a></sup> | 4,291 | 0.965 | 0.95 〜 0.97 | 0.962 | 1198 | 5/5 |
| [鋼の組成と引張強さ（論文）](/ml?data=process&method=rf) <sup><a href="#cite-process">[2]</a></sup> | 1,830 | 0.325 | -0.14 〜 0.45 | 0.330 | 298.5 | 5/5 |
| [無機結晶の弾性率](/ml?data=elastic&method=rf) <sup><a href="#cite-elastic">[12]</a></sup> | 1,181 | 0.504 | 0.46 〜 0.57 | 0.516 | 36.89 | 5/5 |
| [比誘電率](/ml?data=dielectric&method=rf) <sup><a href="#cite-dielectric">[3]</a></sup> | 996 | -0.089 | -0.18 〜 0.04 | 0.084 | 6.613 | 5/5 |
| [熱電材料の zT](/ml?data=thermoelectric&method=rf) <sup><a href="#cite-thermoelectric">[13]</a></sup> | 703 | 0.541 | 0.47 〜 0.66 | 0.496 | 0.1191 | 5/5 |
| [三元合金の非晶質形成](/ml?data=glass&method=rf) <sup><a href="#cite-glass">[14]</a></sup> | 5,000 | 0.214 | 0.16 〜 0.26 | 0.170 | 0.3429 | 5/5 |
| [金属ガラスの局所構造](/ml?data=glassmd&method=rf) <sup><a href="#cite-glassmd">[4]</a></sup> | 40 | 0.765 | 0.59 〜 0.85 | 0.732 | 9.735 | 5/5 |
| [EuIn₂As₂ の抵抗率](/ml?data=transport&method=rf) <sup><a href="#cite-transport">[5]</a></sup> | 1,905 | 0.989 | 0.99 〜 0.99 | 0.911 | 9.61 | 5/5 |
| [二元系状態図の不変反応](/ml?data=phase&method=rf) <sup><a href="#cite-phase">[6]</a></sup> | 5,000 | 0.111 | 0.06 〜 0.12 | 0.101 | 388.5 | 5/5 |
| [論文の特徴語](/ml?data=papers&method=rf) <sup><a href="#cite-papers">[15]</a></sup> | 5,000 | -0.035 | -0.06 〜 0.01 | -0.040 | 0.7843 | 3/5 |

シード値は 42、77、123、157、2026。各回で約2割のグループを評価用に分けます。最大5,000行の抽出もシード値で変わります。同じ組成式・合金系・論文・測定ファイルや同一の説明変数をまとめ、評価用の値を学習から外しました。5回の反復は独立した外部検証ではありません。

決定係数 R² は、評価用の全試料に実測値の平均を一律に割り当てた場合と、モデルの予測とで二乗誤差の総和を比較します。平均を使った場合の誤差が100、モデルの誤差が120なら、R² = 1 − 120/100 = −0.20 です。平均絶対誤差（MAE）の単位は目的変数と同じです。三元合金では完全非晶質かどうかを表す0と1を、論文では登録分野数を回帰の目的変数にしています。これらの R² から分類の正解率は求められません。

全180回の回帰で延べ79,640件を評価しました。基準値と各変数のSHAP値の和を予測値と照合し、差の絶対値は最大2.11e-10でした。CSVには各試行の平均絶対SHAP値が大きい上位3列と値を収録しています。寄与の大きさから因果関係は判断できません。

被覆材別の鉄損（11行）、Fe K端の標準試料（18行）、Mn K端の標準試料（17行）、研究動向の年別比較（10行）では20行の下限に届かないため、回帰・SHAPの精度は掲載していません。

## 二次元でも近い試料は近くに残るか

18種類のうちXANESはFeとMnを分け、計19通りを調べました。表の数値は、同じ行で比較した近傍の一致率（%）です。例えば80%なら、元の空間で近い10試料のうち平均8試料が地図上でも近傍に残ります。

| データ | 比較行数 | PCA | UMAP 標準 / 変更 | t-SNE 標準 / 変更 | PCA 累積寄与率 |
|---|---:|---:|---:|---:|---:|
| [鋼の引張強さ](/ml?data=steel&method=pca) <sup><a href="#cite-steel">[7]</a></sup> | 312 | 55.7 | 70.8 / 68.2 | 79.7 / 78.9 | 38.5 |
| [Fe/MgO の保磁力](/ml?data=composites&method=pca) <sup><a href="#cite-composites">[8]</a></sup> | 274 | 35.9 | 75.1 / 74.2 | 84.1 / 85.6 | 60.0 |
| [磁心の鉄損](/ml?data=core&method=pca) <sup><a href="#cite-core">[1]</a></sup> | 1,000 | 16.6 | 65.8 / 61.1 | 75.6 / 76.3 | 17.1 |
| [永久磁石の磁気分極](/ml?data=magnets&method=pca) <sup><a href="#cite-magnets">[9]</a></sup> | 1,000 | 79.3 | 75.6 / 74.6 | 84.8 / 85.3 | 47.6 |
| [ホイスラー合金の磁気モーメント](/ml?data=heusler&method=pca) <sup><a href="#cite-heusler">[10]</a></sup> | 1,000 | 61.7 | 75.7 / 75.6 | 80.1 / 83.7 | 73.1 |
| [軟磁性薄帯の透磁率](/ml?data=ribbons&method=pca) <sup><a href="#cite-ribbons">[11]</a></sup> | 1,000 | 99.2 | 84.2 / 84.6 | 91.0 / 90.0 | 100.0 |
| [鋼の組成と引張強さ（論文）](/ml?data=process&method=pca) <sup><a href="#cite-process">[2]</a></sup> | 1,000 | 63.5 | 69.0 / 68.4 | 78.5 / 77.0 | 74.4 |
| [無機結晶の弾性率](/ml?data=elastic&method=pca) <sup><a href="#cite-elastic">[12]</a></sup> | 1,000 | 99.2 | 79.2 / 79.9 | 85.6 / 86.2 | 99.1 |
| [比誘電率](/ml?data=dielectric&method=pca) <sup><a href="#cite-dielectric">[3]</a></sup> | 996 | 92.5 | 83.3 / 82.2 | 90.1 / 90.9 | 83.9 |
| [熱電材料の zT](/ml?data=thermoelectric&method=pca) <sup><a href="#cite-thermoelectric">[13]</a></sup> | 703 | 66.2 | 67.5 / 66.1 | 74.1 / 73.4 | 39.8 |
| [三元合金の非晶質形成](/ml?data=glass&method=pca) <sup><a href="#cite-glass">[14]</a></sup> | 1,000 | 30.5 | 62.9 / 59.7 | 70.1 / 70.4 | 7.9 |
| [金属ガラスの局所構造](/ml?data=glassmd&method=pca) <sup><a href="#cite-glassmd">[4]</a></sup> | 40 | 75.3 | 81.5 / 69.8 | 85.8 / 73.3 | 70.1 |
| [被覆材別の鉄損](/ml?data=coatings&method=pca) <sup><a href="#cite-coatings">[16]</a></sup> | 11 | 100.0 | 72.7 / 93.9 | 90.9 / 90.9 | 100.0 |
| [Fe K端の標準試料](/ml?data=xanes&method=pca) <sup><a href="#cite-xanes">[17]</a></sup> | 18 | 86.7 | 76.7 / 78.9 | 82.2 / 83.3 | 75.8 |
| [Mn K端の標準試料](/ml?data=mn&method=pca) <sup><a href="#cite-xanes">[17]</a></sup> | 17 | 84.7 | 74.1 / 76.5 | 82.4 / 85.9 | 66.4 |
| [EuIn₂As₂ の抵抗率](/ml?data=transport&method=pca) <sup><a href="#cite-transport">[5]</a></sup> | 1,000 | 100.0 | 77.3 / 76.7 | 85.1 / 86.2 | 100.0 |
| [二元系状態図の不変反応](/ml?data=phase&method=pca) <sup><a href="#cite-phase">[6]</a></sup> | 1,000 | 73.9 | 73.6 / 72.1 | 79.8 / 79.9 | 95.5 |
| [論文の特徴語](/ml?data=papers&method=pca) <sup><a href="#cite-papers">[15]</a></sup> | 1,000 | 10.1 | 10.9 / 9.6 | 14.2 / 14.6 | 3.7 |
| [研究動向の年別比較](/ml?data=trends&method=pca) <sup><a href="#cite-trends">[18]</a></sup> | 10 | 86.7 | 70.0 / 80.0 | 90.0 / 90.0 | 76.5 |

各手法で通常の上限まで行を使ったときの座標も確認しました。手法間の比較では、シード値42で最大1,000行を抽出し、選択列を標準化した同じデータを使いました。元の空間と二次元のユークリッド距離を使い、自分を除く近傍10件（少数データは行数から1を引いた値の3分の1を切り捨て、最大10件）の一致率を集計しました。同距離の境界は各点に等しく重みを割り当てます。重複が多いと数値が低くなる場合があります。

UMAPの近傍数とt-SNEのPerplexityは標準15、変更後30（95行未満は3）を指定しました。実際の上限はUMAPで行数−1、t-SNEで行数から1を引いた値の3分の1を切り捨てた値です。2条件が同一になる場合もあります。CSVのparameter列が実際の値です。

PCAの累積寄与率は2軸で説明できる分散の割合です。近傍の一致率とは異なります。説明変数が2列で主成分を二つとも残す場合、中心化後の座標軸の向きが変わるだけです。標準化した元の空間と主成分空間で、点どうしの距離は変わりません。論文の頻出語など同じ入力が多い場合、地図上の細かな距離の解釈は控えてください。

## 対象データと制約

その時点の[収録データと出典](/about#datasets)を用いた固定集計です。3か月ごとに更新する論文などは最新の画面と件数や値が異なる場合があります。MagNetは全45ファイルから10万件を抽出してから各手法の上限を適用しています。欠測は選択列単位で除外し、抽出後に一定となる列は標準化の対象から外します。

試行別CSVのn_source_tableは解析用の表の行数、n_validは有効行数、n_usedはその試行の使用行数です。入力ファイルのSHA-256を記録しています。標準条件と変更条件の比較は探索的なものです。実際の研究に使うときは、別の試料や論文で確かめてください。 [計算方法](/about#ml)

<script setup>
import SurrogateNote from '../.vitepress/theme/SurrogateNote.vue'
import References from "../.vitepress/theme/References.vue"
</script>

<References :entries='["core","process","dielectric","glassmd","transport","phase","steel","composites","magnets","heusler","ribbons","elastic","thermoelectric","glass","papers","coatings","xanes","trends"]' />
