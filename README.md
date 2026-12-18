# AI | Bussei.jp

公開先 https://ai.bussei.jp/　GitHub は rd070672/ai.bussei、作業フォルダは ai-bussei です。

## 日常の更新

Node.js 24 を用意し、初回は npm.cmd ci を実行します。PowerShell でこのフォルダを開きます。

| コマンド | 内容 |
| --- | --- |
| `npm.cmd run docs:dev` | データを生成し、ローカルでプレビュー |
| `.\up --check` | 変更一覧だけを表示 |
| `.\test` | AI の単体テストだけを実行。送信なし |
| `.\up --build` | データを生成し本番ビルドを実行。テスト・送信なし |
| `.\up` | 変更をコミットして main に送信。テストとビルドは GitHub Actions で実行 |
| `..\up-all --check` と `..\up-all` | 親の GitHub フォルダに置いたコマンドで5サイトを確認・更新 |

表紙と一覧は src/index.md、背景は src/public/images/top21.png、出典は src/about.md、収録データは data/ です。共通メニューの原本は bussei/portal/.vitepress/theme/Bussei.vue です。

## データを入れ替える

通常のビルドでは収録済みのファイルを使います。手元で再取得する場合は Python 3.12 で以下を実行します。論文だけを更新する場合は最後の Python コマンドだけで構いません。

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r scripts/requirements.txt
.\.venv\Scripts\python scripts/collect.py --check
.\.venv\Scripts\python scripts/experiments.py --check
.\.venv\Scripts\python scripts/properties.py --check
.\.venv\Scripts\python scripts/papers.py
.\up --build
```

- collect.py は無機結晶の弾性特性、experiments.py は二元系状態図、三元非晶質合金、圧粉磁心、薄帯の固定版を照合します。保存する場合のみ --check を外します。原典のハッシュが変化したら、配布条件、版、列と単位を確認してから対応します。
- papers.py は arXiv API に5秒以上の間隔で順にアクセスします。分類に cond-mat.* を含む最大5,000件の初回投稿を対象に、TF-IDF と特異値分解、t-SNE で配置を計算します。公開するのは書誌情報と解析結果です。抄録、PDF、取得時のXMLは含みません。
- 毎週土曜 11:42 JST に GitHub Actions が論文マップを更新します。Actions → Deploy VitePress site to Pages → Run workflow の再取得オプションでも実行できます。データの取得失敗やテスト不合格時は公開処理を中止し、前回の公開を維持します。自動更新結果は Pages にだけ反映し、リポジトリに自動コミットしません。通常の配信時は、公開中の論文データの日付がより新しければそちらを使います。公開時の版を残すには /data/papers.json を日付とともに保存してください。
- properties.py はホイスラー合金、鋼、熱電材料、誘電体の Figshare 固定版を照合します。再生成には --check を外します。データ更新時は出典・件数・欠測と単位を確認し、.vitepress/theme/properties.mjs の比較項目と tests/properties.test.mjs を併せて見直します。
- 解析・加工の方法は [データの出典](https://ai.bussei.jp/about#datasets) にあります。ORCHID、HEFMAG、Fe/MgO、UCSB の CC BY 4.0 データは引用情報を保持します。Figshare の MIT 配布版には [許諾表示](src/public/matminer-license.txt) を添えています。原著、転載図、データの権利はそれぞれの権利者に帰属します。

## ページを追加する

1. 公開許諾、引用情報、単位、欠損処理、版と取得日を記録します。私有データ・APIキーをリポジトリや公開ファイルに置かないでください。公開できないデータは利用条件の範囲内で /local から端末上で処理します。
2. src/phase.md などを参考にページを作り、.vitepress/theme/ に Vue コンポーネントを追加します。.vitepress/theme/research.mjs に出典と計算関数を追加し、tests/ で検証します。新しい収録ファイルを追加する場合は up.cmd の対象も明示します。
3. .vitepress/digest.mjs に配布データとポータルの掲載候補を登録します。src/public/data/ と digest.json は自動生成です。src/index.md の入口、src/about.md の方法と利用条件を更新します。
4. 実測と推定を区別し、同じ絞り込みで図の点数とCSV行数を照合します。公開後は /revision.txt と /digest.json、各ページのグラフ、CSVと出典を確認します。
