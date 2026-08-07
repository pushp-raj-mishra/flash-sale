import fs from "fs/promises";

import pool from "../src/config/db.js";
import { rd_client } from "../src/config/redis.js";
import { ticketQueue } from "../src/infra/queue.js";

const redis = await rd_client.connect();

const schema = await fs.readFile("./schema.sql", "utf8");
const seed = await fs.readFile("./seed.sql", "utf8");

await pool.query(schema);
await pool.query(seed);

await redis.flushAll();

const { rows } = await pool.query(`
SELECT id,total_tickets
FROM events
`);

for (const event of rows) {
  await redis.set(`event:${event.id}:available_tickets`, event.total_tickets);
}

await ticketQueue.obliterate({
  force: true,
});

console.log("Reset Complete");

process.exit();
