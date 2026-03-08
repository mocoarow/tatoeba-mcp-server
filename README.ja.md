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

## MCP サーバーの起動

### npx を使う（開発時）

```shell
TATOEBA_DB_PATH=./tatoeba.db npx tsx src/cmd/server/main.ts
```

### Node.js を使う（ビルド後）

```shell
npm run build
TATOEBA_DB_PATH=./tatoeba.db node dist/cmd/server/main.js
```

### Docker を使う

```shell
docker build -t tatoeba-mcp-server .
docker run -v /path/to/tatoeba.db:/app/tatoeba.db tatoeba-mcp-server
```

### 環境変数

| 変数名 | 説明 | デフォルト値 |
|--------|------|-------------|
| `TATOEBA_DB_PATH` | SQLite データベースのパス | `tatoeba.db` |

### Claude Code での設定

`.mcp.json` に以下を追加します:

#### Docker を使う場合（推奨）

```json
{
  "mcpServers": {
    "tatoeba": {
      "command": "docker",
      "args": [
        "run", "--rm", "-i",
        "-v", "./tatoeba.db:/app/data/tatoeba.db",
        "mocoarow/tatoeba-mcp-server:v0.1.0"
      ]
    }
  }
}
```

`./tatoeba.db` は SQLite データベースファイルのパスに置き換えてください。

そのまま使えるテンプレートとして [`.mcp.json.example`](.mcp.json.example) も参照できます。

#### Node.js を使う場合

```json
{
  "mcpServers": {
    "tatoeba": {
      "command": "node",
      "args": ["/path/to/tatoeba-mcp-server/dist/cmd/server/main.js"],
      "env": {
        "TATOEBA_DB_PATH": "/path/to/tatoeba.db"
      }
    }
  }
}
```

### 利用可能なツール

| ツール名 | 説明 |
|----------|------|
| `search_sentences` | テキストの部分一致で例文を検索 |
| `get_sentence` | 文番号から特定の例文を取得 |
| `get_translations` | 指定した例文の翻訳をすべて取得 |
| `search_sentences_with_translations` | 例文を検索し、翻訳とともに返却 |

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
├── mcp/
│   └── server.ts              # MCP サーバー・ツール登録
├── service/
│   └── sentence-repository.ts # リポジトリインターフェース
└── cmd/
    └── server/
        └── main.ts            # MCP サーバーエントリポイント
```
