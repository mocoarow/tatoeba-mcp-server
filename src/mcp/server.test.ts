import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { initDatabase } from "../gateway/database.js";
import { createSentenceRepository } from "../gateway/sentence-repository.js";
import { createMcpServer } from "./server.js";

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
    insertLink.run(1, 2);
    insertLink.run(3, 4);
  });
  seed();
}

describe("MCP Server", () => {
  let db: Database.Database;
  let client: Client;

  beforeEach(async () => {
    db = initDatabase(":memory:");
    seedTestData(db);

    const repo = createSentenceRepository(db);
    const server = createMcpServer(repo);
    const [clientTransport, serverTransport] =
      InMemoryTransport.createLinkedPair();

    client = new Client({ name: "test-client", version: "1.0.0" });
    await Promise.all([
      client.connect(clientTransport),
      server.connect(serverTransport),
    ]);
  });

  afterEach(async () => {
    await client.close();
    db.close();
  });

  describe("search_sentences", () => {
    it("should return matching sentences", async () => {
      // when
      const result = await client.callTool({
        name: "search_sentences",
        arguments: { query: "Hello" },
      });

      // then
      expect(result.isError).toBeFalsy();
      const content = result.content as { type: string; text: string }[];
      const sentences = JSON.parse(content[0]?.text ?? "[]");
      expect(sentences).toHaveLength(1);
      expect(sentences[0].text).toBe("Hello world");
    });

    it("should filter by language", async () => {
      // when
      const result = await client.callTool({
        name: "search_sentences",
        arguments: { query: "o", language: "jpn" },
      });

      // then
      const content = result.content as { type: string; text: string }[];
      const sentences = JSON.parse(content[0]?.text ?? "[]");
      for (const s of sentences) {
        expect(s.lang3).toBe("jpn");
      }
    });
  });

  describe("get_sentence", () => {
    it("should return the sentence when found", async () => {
      // when
      const result = await client.callTool({
        name: "get_sentence",
        arguments: { sentence_number: 1 },
      });

      // then
      expect(result.isError).toBeFalsy();
      const content = result.content as { type: string; text: string }[];
      const sentence = JSON.parse(content[0]?.text ?? "{}");
      expect(sentence.sentenceNumber).toBe(1);
      expect(sentence.text).toBe("こんにちは世界");
    });

    it("should return error when sentence not found", async () => {
      // when
      const result = await client.callTool({
        name: "get_sentence",
        arguments: { sentence_number: 999 },
      });

      // then
      expect(result.isError).toBe(true);
    });
  });

  describe("get_translations", () => {
    it("should return translation pairs", async () => {
      // when
      const result = await client.callTool({
        name: "get_translations",
        arguments: { sentence_number: 1 },
      });

      // then
      expect(result.isError).toBeFalsy();
      const content = result.content as { type: string; text: string }[];
      const translations = JSON.parse(content[0]?.text ?? "[]");
      expect(translations).toHaveLength(1);
      expect(translations[0].translationSentence.text).toBe("Hello world");
    });
  });

  describe("search_sentences_with_translations", () => {
    it("should return sentence pairs with translations", async () => {
      // when
      const result = await client.callTool({
        name: "search_sentences_with_translations",
        arguments: { query: "こんにちは", target_lang: "eng" },
      });

      // then
      expect(result.isError).toBeFalsy();
      const content = result.content as { type: string; text: string }[];
      const pairs = JSON.parse(content[0]?.text ?? "[]");
      expect(pairs).toHaveLength(1);
      expect(pairs[0].sourceSentence.text).toBe("こんにちは世界");
      expect(pairs[0].translationSentence.text).toBe("Hello world");
    });
  });
});
