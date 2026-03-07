import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import type { Sentence } from "../domain/sentence.js";

const TEXT_LIMIT_LENGTH = 100;
const FALLBACK_DATE = new Date("1970-01-01T00:00:00Z");

function isValidDatetime(value: string): boolean {
  return value !== "\\N" && value !== "0000-00-00 00:00:00";
}

function parseUpdatedAt(time1: string, time2: string): Date {
  if (isValidDatetime(time1)) {
    return new Date(`${time1.replace(" ", "T")}Z`);
  }
  if (isValidDatetime(time2)) {
    return new Date(`${time2.replace(" ", "T")}Z`);
  }
  return FALLBACK_DATE;
}

export async function* readSentences(
  filePath: string,
): AsyncGenerator<Sentence> {
  const stream = createReadStream(filePath, { encoding: "utf-8" });
  const rl = createInterface({
    input: stream,
    crlfDelay: Number.POSITIVE_INFINITY,
  });

  for await (const line of rl) {
    const fields = line.split("\t");

    if (fields.length !== 6) {
      continue;
    }

    const sentenceNumber = Number.parseInt(fields[0] as string, 10);
    if (Number.isNaN(sentenceNumber)) {
      continue;
    }

    const text = fields[2] as string;
    if ([...text].length > TEXT_LIMIT_LENGTH) {
      continue;
    }

    yield {
      sentenceNumber,
      lang3: fields[1] as string,
      text,
      author: fields[3] as string,
      updatedAt: parseUpdatedAt(fields[4] as string, fields[5] as string),
    };
  }
}
