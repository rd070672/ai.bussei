# AI | Bussei.jp

公開先 https://ai.bussei.jp/　リポジトリ rd070672/ai.bussei　作業フォルダ ai-bussei

## 管理

Node.js 24 で npm.cmd ci を実行します。PowerShell から .\up --check で状態とテストを確認し、.\up --build でデータ生成と本番ビルド、.\up でテストとビルド後にコミットして送信します。全5サイトをまとめるときは親フォルダで .\up-all --check または .\up-all を実行してください。

表紙は src/index.md と src/public/images/top21.png、共通メニューは bussei/portal/.vitepress/theme/Bussei.vue が原本です。
