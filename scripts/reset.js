import fs from "fs/promises";
import pool from "../src/config/db.js";
import { rd_client } from "../src/config/redis.js";
import { ticketQueue } from "../src/infra/queue.js";

try {
  const schema = await fs.readFile("./schema.sql", "utf8");
  const seed = await fs.readFile("./seed.sql", "utf8");

  //reset database
  await pool.query(schema);
  await pool.query(seed);

  //reset redis
  await rd_client.flushall();

  const { rows } = await pool.query(`
    SELECT id, total_tickets
    FROM events
  `);

  for (const event of rows) {
    await rd_client.set(
      `event:${event.id}:available_tickets`,
      event.total_tickets,
    );
  }

  await ticketQueue.obliterate({ force: true });

  console.log("✅ Reset Complete");
} catch (error) {
  console.error("❌ Reset Failed:", error);
} finally {
  await pool.end();
  await rd_client.quit();
  await ticketQueue.close();

  process.exit(0);
}
