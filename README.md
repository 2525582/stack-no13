# STACK No.13 ― 第十三書架

存在しない書架に、確かにある記録。人物・世界・物語・信号・画像を保管する、ぱんだの創作アーカイブ施設。

## 構成
- `index.html` ― 画面の骨格（入館ゲート・ヘッダー・目録・フッター）
- `css/style.css` ― デザイン全体（夜／昼の閲覧室）
- `js/app.js` ― ルーティング・検索・絞り込み・演出・信号音
- `data/records.json` ― 記録データ（ここに追加すれば書架が増えます）
- `assets/images/` ― 収蔵画像

## 記録の追加方法
`data/records.json` の `records` に、既存の記録と同じ形式で1件追加してください。
`id` は一意に、`category` は characters / worlds / plots / signals / gallery のいずれか、
`related` には関連記録の `id` を入れてください。画像は `assets/images/` に置き、相対パスで指定します。

© ぱんだ
