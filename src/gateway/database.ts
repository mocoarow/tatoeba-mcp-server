import Database from "better-sqlite3";

const CREATE_SENTENCE_TABLE = `
CREATE TABLE IF NOT EXISTS sentence (
  sentence_number INTEGER NOT NULL,
  lang3 VARCHAR(3) NOT NULL,
  text VARCHAR(500) NOT NULL,
  author VARCHAR(20) NOT NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY(sentence_number)
);`;

const CREATE_LINK_TABLE = `
CREATE TABLE IF NOT EXISTS link (
  src INTEGER NOT NULL,
  dst INTEGER NOT NULL,
  UNIQUE(src, dst),
  FOREIGN KEY(src) REFERENCES sentence(sentence_number),
  FOREIGN KEY(dst) REFERENCES sentence(sentence_number)
);`;

const CREATE_LINK_DST_INDEX =
  "CREATE INDEX IF NOT EXISTS idx_link_dst ON link(dst);";

export function initDatabase(
  dbPath: string,
  options?: { readonly?: boolean },
): Database.Database {
  const readonly = options?.readonly ?? false;

  if (readonly) {
    return new Database(dbPath, { readonly, fileMustExist: true });
  }

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = OFF");
  db.exec(CREATE_SENTENCE_TABLE);
  db.exec(CREATE_LINK_TABLE);
  db.exec(CREATE_LINK_DST_INDEX);
  return db;
}
