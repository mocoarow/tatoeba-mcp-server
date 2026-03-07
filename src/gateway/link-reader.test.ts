import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readLinks } from "~/gateway/link-reader";

async function collectAll<T>(gen: AsyncGenerator<T>): Promise<T[]> {
  const results: T[] = [];
  for await (const item of gen) {
    results.push(item);
  }
  return results;
}

describe("readLinks", () => {
  async function createTsvFile(content: string): Promise<string> {
    const tempDir = await mkdtemp(path.join(tmpdir(), "link-reader-"));
    const filePath = path.join(tempDir, "test.tsv");
    await writeFile(filePath, content, "utf-8");
    return filePath;
  }

  it("should parse valid TSV lines with src and dst", async () => {
    // given
    const tsv = "123\t456\n";
    const filePath = await createTsvFile(tsv);

    // when
    const results = await collectAll(readLinks(filePath));

    // then
    expect(results).toHaveLength(1);
    expect(results[0]).toEqual({ src: 123, dst: 456 });
  });

  it("should parse multiple lines", async () => {
    // given
    const tsv = "1\t2\n3\t4\n5\t6\n";
    const filePath = await createTsvFile(tsv);

    // when
    const results = await collectAll(readLinks(filePath));

    // then
    expect(results).toHaveLength(3);
    expect(results[0]).toEqual({ src: 1, dst: 2 });
    expect(results[1]).toEqual({ src: 3, dst: 4 });
    expect(results[2]).toEqual({ src: 5, dst: 6 });
  });

  it("should skip lines with fewer than 2 columns", async () => {
    // given
    const tsv = "123\n";
    const filePath = await createTsvFile(tsv);

    // when
    const results = await collectAll(readLinks(filePath));

    // then
    expect(results).toHaveLength(0);
  });

  it("should skip lines with non-numeric values", async () => {
    // given
    const tsv = "abc\t456\n";
    const filePath = await createTsvFile(tsv);

    // when
    const results = await collectAll(readLinks(filePath));

    // then
    expect(results).toHaveLength(0);
  });

  it("should handle empty file", async () => {
    // given
    const filePath = await createTsvFile("");

    // when
    const results = await collectAll(readLinks(filePath));

    // then
    expect(results).toHaveLength(0);
  });
});
