import { initDatabase } from "../../gateway/database.js";
import { createSentenceRepository } from "../../gateway/sentence-repository.js";
import { startServer } from "../../mcp/server.js";

const DB_PATH = process.env.TATOEBA_DB_PATH ?? "tatoeba.db";

const db = initDatabase(DB_PATH);
const repo = createSentenceRepository(db);

const shutdown = () => {
  db.close();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

await startServer(repo);
