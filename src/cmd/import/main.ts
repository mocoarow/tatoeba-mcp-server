import path from "node:path";
import type Database from "better-sqlite3";
import type { Link } from "../../domain/link.js";
import type { Sentence } from "../../domain/sentence.js";
import { initDatabase } from "../../gateway/database.js";
import { readLinks } from "../../gateway/link-reader.js";
import { readSentences } from "../../gateway/sentence-reader.js";

const BATCH_SIZE = 10000;

function formatDate(date: Date): string {
  return date.toISOString().replace("T", " ").replace("Z", "").slice(0, 19);
}

async function batchImport<T>(
  source: AsyncGenerator<T>,
  insertMany: (batch: T[]) => void,
  label: string,
): Promise<number> {
  console.info(`[import] start: ${label}`);

  let batch: T[] = [];
  let total = 0;

  for await (const item of source) {
    batch.push(item);
    if (batch.length >= BATCH_SIZE) {
      insertMany(batch);
      total += batch.length;
      console.info(`[import] ${label}: ${total} rows`);
      batch = [];
    }
  }

  if (batch.length > 0) {
    insertMany(batch);
    total += batch.length;
  }

  console.info(`[import] done: ${label} (${total} rows)`);
  return total;
}

function importSentences(
  db: Database.Database,
  filePath: string,
): Promise<number> {
  const insert = db.prepare(
    "INSERT OR IGNORE INTO sentence (sentence_number, lang3, text, author, updated_at) VALUES (?, ?, ?, ?, ?)",
  );
  const insertMany = db.transaction((sentences: Sentence[]) => {
    for (const s of sentences) {
      insert.run(
        s.sentenceNumber,
        s.lang3,
        s.text,
        s.author,
        formatDate(s.updatedAt),
      );
    }
  });

  return batchImport(
    readSentences(filePath),
    insertMany,
    path.basename(filePath),
  );
}

function importLinks(db: Database.Database, filePath: string): Promise<number> {
  const insert = db.prepare(
    "INSERT OR IGNORE INTO link (src, dst) VALUES (?, ?)",
  );
  const insertMany = db.transaction((links: Link[]) => {
    for (const l of links) {
      insert.run(l.src, l.dst);
    }
  });

  return batchImport(readLinks(filePath), insertMany, path.basename(filePath));
}

async function main(): Promise<void> {
  const dataDir = process.argv[2] ?? ".";
  const dbPath = process.argv[3] ?? "tatoeba.db";

  console.info(`[import] dataDir: ${dataDir}`);
  console.info(`[import] dbPath: ${dbPath}`);

  const db = initDatabase(dbPath);

  try {
    await importSentences(db, path.join(dataDir, "jpn_sentences_detailed.tsv"));
    await importSentences(db, path.join(dataDir, "eng_sentences_detailed.tsv"));
    await importLinks(db, path.join(dataDir, "links.csv"));
    console.info("[import] all done");
  } finally {
    db.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
