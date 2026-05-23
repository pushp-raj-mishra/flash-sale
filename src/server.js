import Fastify from "fastify";
import pool from "./db.js";
import { rd_client } from "./redis.js";
const app = Fastify();

const redisClient = await rd_client.connect();

app.post("/buy-ticket", async (request, reply) => {
  const current_count = await redisClient.decr("available_tickets");
  if (current_count < 0) {
    return {
      success: false,
      reason: "Sold Out",
    };
  }
  const client = await pool.connect();
  try {
    await client.query(`BEGIN`);
    const result = await client.query(`
      SELECT id
      FROM tickets
      WHERE is_available = true
      LIMIT 1
      FOR UPDATE
      SKIP LOCKED`);
    if (result.rows.length == 0) {
      throw new Error("Sold Out");
    }
    const ticket = result.rows[0];

    await client.query(
      `
      UPDATE tickets
      SET is_available = false,
      user_id = $1
      WHERE id = $2
      `,
      [request.body.userId, ticket.id],
    );

    await client.query(
      `
      INSERT INTO orders (user_id, ticket_id)
      VALUES ($1, $2)
      `,
      [request.body.userId, ticket.id],
    );

    // throw new Error("Simulated Server Crash");
    await client.query("COMMIT");
    // await redisClient.decr("available_tickets");
    return {
      success: true,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    await redisClient.incr("available_tickets");
    console.log(error.message);
    return {
      success: false,
      reason: error.message,
    };
  } finally {
    client.release();
  }
});

try {
  await app.listen({ port: 3000 });
  console.log("Server running on port 3000");
} catch (err) {
  console.log(err);
  process.exit(1);
}
