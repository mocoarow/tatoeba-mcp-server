import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import type { Link } from "../domain/link.js";

export async function* readLinks(filePath: string): AsyncGenerator<Link> {
  const stream = createReadStream(filePath, { encoding: "utf-8" });
  const rl = createInterface({
    input: stream,
    crlfDelay: Number.POSITIVE_INFINITY,
  });

  for await (const line of rl) {
    const fields = line.split("\t");
    if (fields.length < 2) {
      continue;
    }

    const src = Number.parseInt(fields[0] as string, 10);
    const dst = Number.parseInt(fields[1] as string, 10);
    if (Number.isNaN(src) || Number.isNaN(dst)) {
      continue;
    }

    yield { src, dst };
  }
}
