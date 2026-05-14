import Fastify from "fastify";
import pool from "./db.js";

const app = Fastify();

app.post("/buy-ticket", async (request, reply) => {
  try {
    const results = await pool.query(
      "select count(*) from tickets where is_available = true",
    );
    const availableTickets = results.rows[0].count;
    return {
      available: availableTickets,
    };
  } catch (error) {
    console.log(error);
    reply.status(500);
    return {
      error: "Database Error",
    };
  }
});

try {
  await app.listen({ port: 3000 });
  console.log("Server running on port 3000");
} catch (err) {
  console.log(err);
  process.exit(1);
}
