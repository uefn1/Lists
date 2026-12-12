# Lists

Webサイトをグループ・サブグループで整理する、GitHub Pages 対応の静的Webアプリです。

## Features

- グループ → サブグループ → Webサイトの3階層で整理
- サイトの追加・編集・削除（名前、URL、説明）
- グループ／サブグループの追加・編集・削除
- サイト名・URL・説明・所属グループを横断検索
- localStorage への自動保存と手動保存
- JSON形式のインポート／エクスポート
- PC・スマートフォン対応

## Run locally

```sh
python -m http.server 8000
```

ブラウザで http://localhost:8000 を開きます。ビルドや依存パッケージは不要です。

## Data and backup

データはブラウザの localStorage（キー: `lists-library-v1`）に保存されます。ブラウザや端末をまたいで同期はされません。定期的に「エクスポート」からJSONバックアップを保存してください。インポートは現在のデータを置き換えます。

## GitHub Pages

リポジトリの Pages 設定で公開元を設定すると利用できます。アプリ側では Pages の設定・デプロイ設定を変更しません。
