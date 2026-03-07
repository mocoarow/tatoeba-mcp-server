import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import type { SentenceRepository } from "../service/sentence-repository.js";

export function createMcpServer(repo: SentenceRepository): McpServer {
  const server = new McpServer({
    name: "tatoeba-mcp-server",
    version: "1.0.0",
  });

  server.registerTool(
    "search_sentences",
    {
      description: "Search sentences by partial text match",
      inputSchema: z.object({
        query: z.string().min(1).describe("Search query text"),
        language: z
          .string()
          .length(3)
          .optional()
          .describe("ISO 639-3 language code to filter source sentences"),
        target_lang: z
          .string()
          .length(3)
          .optional()
          .describe(
            "ISO 639-3 language code to filter by translation availability",
          ),
        limit: z
          .number()
          .int()
          .min(1)
          .max(100)
          .optional()
          .describe("Maximum number of results (default: 20)"),
        offset: z
          .number()
          .int()
          .min(0)
          .optional()
          .describe("Number of results to skip"),
        random: z.boolean().optional().describe("Randomize result order"),
      }),
    },
    ({ query, language, target_lang, limit, offset, random }) => {
      const sentences = repo.searchSentences({
        query,
        language,
        targetLang: target_lang,
        limit: limit ?? 20,
        offset: offset ?? 0,
        random: random ?? false,
      });

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(sentences, null, 2) },
        ],
      };
    },
  );

  server.registerTool(
    "get_sentence",
    {
      description: "Get a specific sentence by its sentence number",
      inputSchema: z.object({
        sentence_number: z
          .number()
          .int()
          .describe("The sentence number to look up"),
      }),
    },
    ({ sentence_number }) => {
      const sentence = repo.findBySentenceNumber(sentence_number);

      if (!sentence) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Sentence not found: ${sentence_number}`,
            },
          ],
          isError: true,
        };
      }

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(sentence, null, 2) },
        ],
      };
    },
  );

  server.registerTool(
    "get_translations",
    {
      description:
        "Get all sentences that are translations of a given sentence",
      inputSchema: z.object({
        sentence_number: z
          .number()
          .int()
          .describe("The sentence number to find translations for"),
      }),
    },
    ({ sentence_number }) => {
      const translations = repo.findTranslations(sentence_number);

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(translations, null, 2),
          },
        ],
      };
    },
  );

  server.registerTool(
    "search_sentences_with_translations",
    {
      description:
        "Search sentences by partial text match and return with translations",
      inputSchema: z.object({
        query: z.string().min(1).describe("Search query text"),
        language: z
          .string()
          .length(3)
          .optional()
          .describe("ISO 639-3 language code to filter source sentences"),
        target_lang: z
          .string()
          .length(3)
          .describe(
            "ISO 639-3 language code for translation language (required)",
          ),
        limit: z
          .number()
          .int()
          .min(1)
          .max(100)
          .optional()
          .describe("Maximum number of results (default: 20)"),
        offset: z
          .number()
          .int()
          .min(0)
          .optional()
          .describe("Number of results to skip"),
        random: z.boolean().optional().describe("Randomize result order"),
      }),
    },
    ({ query, language, target_lang, limit, offset, random }) => {
      const results = repo.searchSentencesWithTranslations({
        query,
        language,
        targetLang: target_lang,
        limit: limit ?? 20,
        offset: offset ?? 0,
        random: random ?? false,
      });

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(results, null, 2) },
        ],
      };
    },
  );

  return server;
}

export async function startServer(repo: SentenceRepository): Promise<void> {
  const server = createMcpServer(repo);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
