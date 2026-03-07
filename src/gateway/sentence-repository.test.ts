import type Database from "better-sqlite3";
import { afterEach, describe, expect, it } from "vitest";
import type { SentenceRepository } from "../service/sentence-repository.js";
import { initDatabase } from "./database.js";
import { createSentenceRepository } from "./sentence-repository.js";

function seedTestData(db: Database.Database): void {
  const insertSentence = db.prepare(
    "INSERT INTO sentence (sentence_number, lang3, text, author, updated_at) VALUES (?, ?, ?, ?, ?)",
  );
  const insertLink = db.prepare("INSERT INTO link (src, dst) VALUES (?, ?)");

  const seed = db.transaction(() => {
    insertSentence.run(
      1,
      "jpn",
      "こんにちは世界",
      "taro",
      "2020-01-01 00:00:00",
    );
    insertSentence.run(2, "eng", "Hello world", "john", "2020-01-01 00:00:00");
    insertSentence.run(
      3,
      "jpn",
      "おはようございます",
      "taro",
      "2020-01-01 00:00:00",
    );
    insertSentence.run(4, "eng", "Good morning", "john", "2020-01-01 00:00:00");
    insertSentence.run(
      5,
      "fra",
      "Bonjour le monde",
      "pierre",
      "2020-01-01 00:00:00",
    );
    insertLink.run(1, 2);
    insertLink.run(1, 5);
    insertLink.run(3, 4);
  });
  seed();
}

function setupRepo(): { db: Database.Database; repo: SentenceRepository } {
  const db = initDatabase(":memory:");
  seedTestData(db);
  const repo = createSentenceRepository(db);
  return { db, repo };
}

describe("createSentenceRepository", () => {
  let db: Database.Database | undefined;

  afterEach(() => {
    db?.close();
  });

  describe("findBySentenceNumber", () => {
    it("should return sentence when it exists", () => {
      // given
      const setup = setupRepo();
      db = setup.db;

      // when
      const sentence = setup.repo.findBySentenceNumber(1);

      // then
      expect(sentence).toBeDefined();
      expect(sentence?.sentenceNumber).toBe(1);
      expect(sentence?.lang3).toBe("jpn");
      expect(sentence?.text).toBe("こんにちは世界");
      expect(sentence?.author).toBe("taro");
    });

    it("should return undefined when sentence does not exist", () => {
      // given
      const setup = setupRepo();
      db = setup.db;

      // when
      const sentence = setup.repo.findBySentenceNumber(999);

      // then
      expect(sentence).toBeUndefined();
    });
  });

  describe("searchSentences", () => {
    it("should find sentences by partial text match", () => {
      // given
      const setup = setupRepo();
      db = setup.db;

      // when
      const results = setup.repo.searchSentences({
        query: "Hello",
        limit: 20,
        offset: 0,
        random: false,
      });

      // then
      expect(results).toHaveLength(1);
      expect(results[0]?.text).toBe("Hello world");
    });

    it("should filter by language", () => {
      // given
      const setup = setupRepo();
      db = setup.db;

      // when
      const results = setup.repo.searchSentences({
        query: "こ",
        language: "jpn",
        limit: 20,
        offset: 0,
        random: false,
      });

      // then
      expect(results).toHaveLength(1);
      expect(results[0]?.lang3).toBe("jpn");
    });

    it("should filter by target_lang (sentences that have translations in target language)", () => {
      // given
      const setup = setupRepo();
      db = setup.db;

      // when
      const results = setup.repo.searchSentences({
        query: "こんにちは",
        targetLang: "eng",
        limit: 20,
        offset: 0,
        random: false,
      });

      // then
      expect(results).toHaveLength(1);
      expect(results[0]?.sentenceNumber).toBe(1);
    });

    it("should respect limit and offset", () => {
      // given
      const setup = setupRepo();
      db = setup.db;

      // when
      const results = setup.repo.searchSentences({
        query: "o",
        limit: 1,
        offset: 0,
        random: false,
      });

      // then
      expect(results).toHaveLength(1);
    });
  });

  describe("searchSentencesWithTranslations", () => {
    it("should return sentence pairs with translations", () => {
      // given
      const setup = setupRepo();
      db = setup.db;

      // when
      const results = setup.repo.searchSentencesWithTranslations({
        query: "こんにちは",
        targetLang: "eng",
        limit: 20,
        offset: 0,
        random: false,
      });

      // then
      expect(results).toHaveLength(1);
      expect(results[0]?.sourceSentence.text).toBe("こんにちは世界");
      expect(results[0]?.translationSentence.text).toBe("Hello world");
    });

    it("should throw when target_lang is not provided", () => {
      // given
      const setup = setupRepo();
      db = setup.db;

      // when / then
      expect(() =>
        setup.repo.searchSentencesWithTranslations({
          query: "こんにちは",
          limit: 20,
          offset: 0,
          random: false,
        }),
      ).toThrow("target_lang is required");
    });
  });

  describe("findTranslations", () => {
    it("should return all translation pairs for a sentence", () => {
      // given
      const setup = setupRepo();
      db = setup.db;

      // when
      const results = setup.repo.findTranslations(1);

      // then
      expect(results).toHaveLength(2);
      const translationTexts = results.map((r) => r.translationSentence.text);
      expect(translationTexts).toContain("Hello world");
      expect(translationTexts).toContain("Bonjour le monde");
    });

    it("should return empty array when no translations exist", () => {
      // given
      const setup = setupRepo();
      db = setup.db;

      // when
      const results = setup.repo.findTranslations(999);

      // then
      expect(results).toHaveLength(0);
    });
  });
});
