# tatoeba-mcp-server

[Japanese](README.ja.md)

An MCP server for searching [Tatoeba](https://tatoeba.org/) example sentences.

Imports Tatoeba TSV data into SQLite and provides sentence search via the MCP protocol.

## Requirements

- Node.js 20+
- npm

## Setup

```shell
npm install
```

## Data Preparation

Download data from [Tatoeba Downloads](https://tatoeba.org/en/downloads).

### Sentence Data

```shell
wget https://downloads.tatoeba.org/exports/per_language/jpn/jpn_sentences_detailed.tsv.bz2
wget https://downloads.tatoeba.org/exports/per_language/eng/eng_sentences_detailed.tsv.bz2

bunzip2 jpn_sentences_detailed.tsv.bz2
bunzip2 eng_sentences_detailed.tsv.bz2
```

Format: `Sentence id [tab] Lang [tab] Text [tab] Username [tab] Date added [tab] Date last modified`

### Translation Link Data

```shell
wget https://downloads.tatoeba.org/exports/links.tar.bz2
tar -xf links.tar.bz2
```

Format: `Sentence id [tab] Translation id`

## Import into SQLite

Import the downloaded TSV files into SQLite.

```shell
npx tsx src/cmd/import/main.ts <data-directory> <db-output-path>
```

Example:

```shell
npx tsx src/cmd/import/main.ts . tatoeba.db
```

- 1st argument: Directory containing TSV files (default: `.`)
- 2nd argument: Output SQLite DB path (default: `tatoeba.db`)

Files imported:

1. `jpn_sentences_detailed.tsv` - Japanese sentences
2. `eng_sentences_detailed.tsv` - English sentences
3. `links.csv` - Translation links

Sentences exceeding 100 characters are skipped.

## Development

```shell
# Run tests
npm test

# Run tests (watch mode)
npm run test:watch

# Type check & lint
npm run check

# Format
npm run format
```

### Conventional Commits

This project uses [Conventional Commits](https://www.conventionalcommits.org/).

#### Setting up pre-commit hooks

```shell
pip install pre-commit
pre-commit install --hook-type commit-msg
```

## Project Structure

```text
src/
├── cmd/
│   └── import/
│       └── main.ts            # Import CLI entry point
├── domain/
│   ├── sentence.ts            # Sentence type definition
│   └── link.ts                # Link type definition
├── gateway/
│   ├── database.ts            # SQLite DB initialization & table creation
│   ├── sentence-reader.ts     # sentences_detailed.tsv parser
│   └── link-reader.ts         # links.csv parser
└── main.ts                    # MCP server (in development)
```
