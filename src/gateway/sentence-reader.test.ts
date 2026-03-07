import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readSentences } from "~/gateway/sentence-reader";

async function collectAll<T>(gen: AsyncGenerator<T>): Promise<T[]> {
  const results: T[] = [];
  for await (const item of gen) {
    results.push(item);
  }
  return results;
}

describe("readSentences", () => {
  async function createTsvFile(content: string): Promise<string> {
    const tempDir = await mkdtemp(path.join(tmpdir(), "sentence-reader-"));
    const filePath = path.join(tempDir, "test.tsv");
    await writeFile(filePath, content, "utf-8");
    return filePath;
  }

  it("should parse valid 6-column TSV lines", async () => {
    // given
    const tsv =
      "123\tjpn\tこんにちは\tauthor1\t2020-01-01 00:00:00\t2020-02-01 12:00:00\n";
    const filePath = await createTsvFile(tsv);

    // when
    const results = await collectAll(readSentences(filePath));

    // then
    expect(results).toHaveLength(1);
    expect(results[0]).toEqual({
      sentenceNumber: 123,
      lang3: "jpn",
      text: "こんにちは",
      author: "author1",
      updatedAt: new Date("2020-01-01T00:00:00Z"),
    });
  });

  it("should skip lines with fewer than 6 columns", async () => {
    // given
    const tsv = "123\tjpn\tこんにちは\n";
    const filePath = await createTsvFile(tsv);

    // when
    const results = await collectAll(readSentences(filePath));

    // then
    expect(results).toHaveLength(0);
  });

  it("should skip lines where text exceeds 100 characters", async () => {
    // given
    const longText = "あ".repeat(101);
    const tsv = `123\tjpn\t${longText}\tauthor1\t2020-01-01 00:00:00\t2020-02-01 12:00:00\n`;
    const filePath = await createTsvFile(tsv);

    // when
    const results = await collectAll(readSentences(filePath));

    // then
    expect(results).toHaveLength(0);
  });

  it("should allow text with exactly 100 characters", async () => {
    // given
    const text = "あ".repeat(100);
    const tsv = `123\tjpn\t${text}\tauthor1\t2020-01-01 00:00:00\t2020-02-01 12:00:00\n`;
    const filePath = await createTsvFile(tsv);

    // when
    const results = await collectAll(readSentences(filePath));

    // then
    expect(results).toHaveLength(1);
  });

  it("should use fallback date when time1 is \\N and time2 is \\N", async () => {
    // given
    const tsv = "123\tjpn\tこんにちは\tauthor1\t\\N\t\\N\n";
    const filePath = await createTsvFile(tsv);

    // when
    const results = await collectAll(readSentences(filePath));

    // then
    expect(results).toHaveLength(1);
    expect(results[0]?.updatedAt).toEqual(new Date("1970-01-01T00:00:00Z"));
  });

  it("should use fallback date when time is 0000-00-00 00:00:00", async () => {
    // given
    const tsv =
      "123\tjpn\tこんにちは\tauthor1\t0000-00-00 00:00:00\t0000-00-00 00:00:00\n";
    const filePath = await createTsvFile(tsv);

    // when
    const results = await collectAll(readSentences(filePath));

    // then
    expect(results).toHaveLength(1);
    expect(results[0]?.updatedAt).toEqual(new Date("1970-01-01T00:00:00Z"));
  });

  it("should use time2 when time1 is invalid but time2 is valid", async () => {
    // given
    const tsv = "123\tjpn\tこんにちは\tauthor1\t\\N\t2023-05-15 10:30:00\n";
    const filePath = await createTsvFile(tsv);

    // when
    const results = await collectAll(readSentences(filePath));

    // then
    expect(results).toHaveLength(1);
    expect(results[0]?.updatedAt).toEqual(new Date("2023-05-15T10:30:00Z"));
  });

  it("should parse multiple lines", async () => {
    // given
    const tsv = [
      "1\tjpn\tこんにちは\tauthor1\t2020-01-01 00:00:00\t2020-01-01 00:00:00",
      "2\teng\tHello\tauthor2\t2020-02-01 00:00:00\t2020-02-01 00:00:00",
      "3\tjpn\tさようなら\tauthor3\t2020-03-01 00:00:00\t2020-03-01 00:00:00",
    ].join("\n");
    const filePath = await createTsvFile(tsv);

    // when
    const results = await collectAll(readSentences(filePath));

    // then
    expect(results).toHaveLength(3);
    expect(results[0]?.sentenceNumber).toBe(1);
    expect(results[1]?.sentenceNumber).toBe(2);
    expect(results[2]?.sentenceNumber).toBe(3);
  });

  it("should skip lines with non-numeric sentence number", async () => {
    // given
    const tsv =
      "abc\tjpn\tこんにちは\tauthor1\t2020-01-01 00:00:00\t2020-01-01 00:00:00\n";
    const filePath = await createTsvFile(tsv);

    // when
    const results = await collectAll(readSentences(filePath));

    // then
    expect(results).toHaveLength(0);
  });
});
