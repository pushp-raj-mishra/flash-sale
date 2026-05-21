import Fastify from "fastify";
import pool from "./db.js";

const app = Fastify();

app.post("/buy-ticket", async (request, reply) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const results = await client.query(`
      SELECT id
      FROM tickets
      WHERE is_available = true
      LIMIT 1
      FOR UPDATE
      SKIP LOCKED`);

    const available = results.rows.length;
    if (available == 0) {
      throw new Error("Sold Out");
    }
    const ticket = results.rows[0];
    await client.query(
      `
      UPDATE tickets
      SET is_available = false, user_id = $1
      WHERE id = $2`,
      [request.body.userId, ticket.id],
    );
    await client.query("COMMIT");
    return {
      success: true,
      ticketID: ticket.id,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    console.log(error.message);
    return {
      success: false,
      reason: "Sold Out",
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
