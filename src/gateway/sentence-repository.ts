import type Database from "better-sqlite3";
import type { Sentence } from "../domain/sentence.js";
import type {
  SearchSentencesParameter,
  SentenceRepository,
  SentenceWithTranslation,
} from "../service/sentence-repository.js";

interface SentenceRow {
  sentence_number: number;
  lang3: string;
  text: string;
  author: string;
  updated_at: string;
}

interface SentencePairRow {
  src_sentence_number: number;
  src_lang3: string;
  src_text: string;
  src_author: string;
  src_updated_at: string;
  dst_sentence_number: number;
  dst_lang3: string;
  dst_text: string;
  dst_author: string;
  dst_updated_at: string;
}

function toSentence(row: SentenceRow): Sentence {
  return {
    sentenceNumber: row.sentence_number,
    lang3: row.lang3,
    text: row.text,
    author: row.author === "\\N" ? "" : row.author,
    updatedAt: new Date(row.updated_at),
  };
}

function escapeLikePattern(query: string): string {
  return query.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

function toSentencePair(row: SentencePairRow): SentenceWithTranslation {
  return {
    sourceSentence: {
      sentenceNumber: row.src_sentence_number,
      lang3: row.src_lang3,
      text: row.src_text,
      author: row.src_author === "\\N" ? "" : row.src_author,
      updatedAt: new Date(row.src_updated_at),
    },
    translationSentence: {
      sentenceNumber: row.dst_sentence_number,
      lang3: row.dst_lang3,
      text: row.dst_text,
      author: row.dst_author === "\\N" ? "" : row.dst_author,
      updatedAt: new Date(row.dst_updated_at),
    },
  };
}

export function createSentenceRepository(
  db: Database.Database,
): SentenceRepository {
  return {
    findBySentenceNumber(sentenceNumber: number): Sentence | undefined {
      const row = db
        .prepare("SELECT * FROM sentence WHERE sentence_number = ?")
        .get(sentenceNumber) as SentenceRow | undefined;
      return row ? toSentence(row) : undefined;
    },

    searchSentences(param: SearchSentencesParameter): Sentence[] {
      const conditions: string[] = ["s.text LIKE ? ESCAPE '\\'"];
      const params: unknown[] = [`%${escapeLikePattern(param.query)}%`];

      if (param.language) {
        conditions.push("s.lang3 = ?");
        params.push(param.language);
      }

      let sql: string;

      if (param.targetLang) {
        conditions.push("ts.lang3 = ?");
        params.push(param.targetLang);

        sql = `
          SELECT DISTINCT s.sentence_number, s.lang3, s.text, s.author, s.updated_at
          FROM sentence s
          JOIN link l ON s.sentence_number = l.src
          JOIN sentence ts ON l.dst = ts.sentence_number
          WHERE ${conditions.join(" AND ")}
        `;
      } else {
        sql = `
          SELECT s.sentence_number, s.lang3, s.text, s.author, s.updated_at
          FROM sentence s
          WHERE ${conditions.join(" AND ")}
        `;
      }

      if (param.random) {
        sql += " ORDER BY RANDOM()";
      }

      sql += " LIMIT ? OFFSET ?";
      params.push(param.limit, param.offset);

      const rows = db.prepare(sql).all(...params) as SentenceRow[];
      return rows.map(toSentence);
    },

    searchSentencesWithTranslations(
      param: SearchSentencesParameter,
    ): SentenceWithTranslation[] {
      if (!param.targetLang) {
        throw new Error("target_lang is required for translation search");
      }

      const conditions: string[] = [
        "s.text LIKE ? ESCAPE '\\'",
        "ts.lang3 = ?",
      ];
      const params: unknown[] = [
        `%${escapeLikePattern(param.query)}%`,
        param.targetLang,
      ];

      if (param.language) {
        conditions.push("s.lang3 = ?");
        params.push(param.language);
      }

      let sql = `
        SELECT
          s.sentence_number AS src_sentence_number, s.lang3 AS src_lang3,
          s.text AS src_text, s.author AS src_author, s.updated_at AS src_updated_at,
          ts.sentence_number AS dst_sentence_number, ts.lang3 AS dst_lang3,
          ts.text AS dst_text, ts.author AS dst_author, ts.updated_at AS dst_updated_at
        FROM sentence s
        JOIN link l ON s.sentence_number = l.src
        JOIN sentence ts ON l.dst = ts.sentence_number
        WHERE ${conditions.join(" AND ")}
      `;

      if (param.random) {
        sql += " ORDER BY RANDOM()";
      }

      sql += " LIMIT ? OFFSET ?";
      params.push(param.limit, param.offset);

      const rows = db.prepare(sql).all(...params) as SentencePairRow[];
      return rows.map(toSentencePair);
    },

    findTranslations(sentenceNumber: number): SentenceWithTranslation[] {
      const sql = `
        SELECT
          s.sentence_number AS src_sentence_number, s.lang3 AS src_lang3,
          s.text AS src_text, s.author AS src_author, s.updated_at AS src_updated_at,
          ts.sentence_number AS dst_sentence_number, ts.lang3 AS dst_lang3,
          ts.text AS dst_text, ts.author AS dst_author, ts.updated_at AS dst_updated_at
        FROM link l
        JOIN sentence s ON l.src = s.sentence_number
        JOIN sentence ts ON l.dst = ts.sentence_number
        WHERE l.src = ?
      `;

      const rows = db.prepare(sql).all(sentenceNumber) as SentencePairRow[];

      return rows.map(toSentencePair);
    },
  };
}
