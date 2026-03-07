import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type Database from "better-sqlite3";
import { afterEach, describe, expect, it } from "vitest";
import { initDatabase } from "~/gateway/database";

describe("initDatabase", () => {
  let db: Database.Database | undefined;

  afterEach(() => {
    db?.close();
  });

  it("should create sentence and link tables", async () => {
    // given
    const tempDir = await mkdtemp(path.join(tmpdir(), "db-test-"));
    const dbPath = path.join(tempDir, "test.db");

    // when
    db = initDatabase(dbPath);

    // then
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name",
      )
      .all() as { name: string }[];

    const tableNames = tables.map((t) => t.name);
    expect(tableNames).toContain("sentence");
    expect(tableNames).toContain("link");
  });

  it("should allow inserting and querying sentences", async () => {
    // given
    const tempDir = await mkdtemp(path.join(tmpdir(), "db-test-"));
    const dbPath = path.join(tempDir, "test.db");
    db = initDatabase(dbPath);

    // when
    db.prepare(
      "INSERT INTO sentence (sentence_number, lang3, text, author, updated_at) VALUES (?, ?, ?, ?, ?)",
    ).run(1, "jpn", "こんにちは", "author1", "2020-01-01 00:00:00");

    // then
    const row = db
      .prepare("SELECT * FROM sentence WHERE sentence_number = ?")
      .get(1) as { sentence_number: number; lang3: string; text: string };

    expect(row.sentence_number).toBe(1);
    expect(row.lang3).toBe("jpn");
    expect(row.text).toBe("こんにちは");
  });

  it("should allow inserting and querying links", async () => {
    // given
    const tempDir = await mkdtemp(path.join(tmpdir(), "db-test-"));
    const dbPath = path.join(tempDir, "test.db");
    db = initDatabase(dbPath);

    // Insert referenced sentences first (FK is off, but for correctness)
    db.prepare(
      "INSERT INTO sentence (sentence_number, lang3, text, author, updated_at) VALUES (?, ?, ?, ?, ?)",
    ).run(1, "jpn", "こんにちは", "a", "2020-01-01 00:00:00");
    db.prepare(
      "INSERT INTO sentence (sentence_number, lang3, text, author, updated_at) VALUES (?, ?, ?, ?, ?)",
    ).run(2, "eng", "Hello", "b", "2020-01-01 00:00:00");

    // when
    db.prepare("INSERT INTO link (src, dst) VALUES (?, ?)").run(1, 2);

    // then
    const row = db
      .prepare("SELECT * FROM link WHERE src = ? AND dst = ?")
      .get(1, 2) as { src: number; dst: number };

    expect(row.src).toBe(1);
    expect(row.dst).toBe(2);
  });
});
