# tatoeba-mcp-server

[English](README.md)

[Tatoeba](https://tatoeba.org/) の例文データを検索する MCP サーバー。

Tatoeba の TSV データを SQLite にインポートし、MCP プロトコル経由で例文検索を提供します。

## 必要要件

- Node.js 20+
- npm

## セットアップ

```shell
npm install
```

## データの準備

[Tatoeba Downloads](https://tatoeba.org/ja/downloads) からデータをダウンロードします。

### 例文データ

```shell
wget https://downloads.tatoeba.org/exports/per_language/jpn/jpn_sentences_detailed.tsv.bz2
wget https://downloads.tatoeba.org/exports/per_language/eng/eng_sentences_detailed.tsv.bz2

bunzip2 jpn_sentences_detailed.tsv.bz2
bunzip2 eng_sentences_detailed.tsv.bz2
```

フォーマット: `Sentence id [tab] Lang [tab] Text [tab] Username [tab] Date added [tab] Date last modified`

### 翻訳リンクデータ

```shell
wget https://downloads.tatoeba.org/exports/links.tar.bz2
tar -xf links.tar.bz2
```

フォーマット: `Sentence id [tab] Translation id`

## SQLite へのインポート

ダウンロードした TSV ファイルを SQLite にインポートします。

```shell
npx tsx src/cmd/import/main.ts <データディレクトリ> <DB出力先>
```

例:

```shell
npx tsx src/cmd/import/main.ts . tatoeba.db
```

- 第1引数: TSV ファイルが配置されたディレクトリ（デフォルト: `.`）
- 第2引数: 出力する SQLite DB のパス（デフォルト: `tatoeba.db`）

インポートされるファイル:

1. `jpn_sentences_detailed.tsv` - 日本語例文
2. `eng_sentences_detailed.tsv` - 英語例文
3. `links.csv` - 翻訳リンク

100文字を超える例文はスキップされます。

## 開発

```shell
# テスト実行
npm test

# テスト（ウォッチモード）
npm run test:watch

# 型チェック & lint
npm run check

# フォーマット
npm run format
```

### Conventional Commits

このプロジェクトでは [Conventional Commits](https://www.conventionalcommits.org/) を採用しています。

#### pre-commit hooks のセットアップ

```shell
pip install pre-commit
pre-commit install --hook-type commit-msg
```

## プロジェクト構成

```text
src/
├── cmd/
│   └── import/
│       └── main.ts            # インポート CLI エントリポイント
├── domain/
│   ├── sentence.ts            # Sentence 型定義
│   └── link.ts                # Link 型定義
├── gateway/
│   ├── database.ts            # SQLite DB 初期化・テーブル作成
│   ├── sentence-reader.ts     # sentences_detailed.tsv パーサー
│   └── link-reader.ts         # links.csv パーサー
└── main.ts                    # MCP サーバー（開発中）
```
