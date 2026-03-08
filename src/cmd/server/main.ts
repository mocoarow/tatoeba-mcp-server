import { initDatabase } from "../../gateway/database.js";
import { createSentenceRepository } from "../../gateway/sentence-repository.js";
import { startServer } from "../../mcp/server.js";

const DB_PATH = process.env.TATOEBA_DB_PATH ?? "tatoeba.db";

console.error(`Starting tatoeba-mcp-server with database: ${DB_PATH}`);

const db = initDatabase(DB_PATH, { readonly: true });

if (!db.open) {
  console.error("Failed to open database connection");
  process.exit(1);
}

const sentenceCount = db
  .prepare("SELECT count(*) as cnt FROM sentence")
  .get() as { cnt: number };
console.error(`Database connected: ${sentenceCount.cnt} sentences loaded`);

const repo = createSentenceRepository(db);

const shutdown = () => {
  db.close();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

await startServer(repo);

console.error("Server started successfully");
