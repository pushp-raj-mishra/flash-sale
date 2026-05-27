import Fastify from "fastify";
import pool from "./db.js";
import { rd_client } from "./redis.js";
import { ticketQueue } from "./queue.js";
const app = Fastify();

const redisClient = await rd_client.connect();

app.post("/buy-ticket", async (request, reply) => {
  const userId = request.body.userId;
  const eventId = request.body.eventId;
  const current_count = await redisClient.decr(
    `event:${eventId}:available_tickets`,
  );
  if (current_count < 0) {
    return {
      success: false,
      reason: "Sold Out",
    };
  }
  await ticketQueue.add("process-order", {
    userId: userId,
    eventId: eventId,
  });
  return {
    success: true,
    message: "You are in the queue. Order Processing",
  };
});

app.post("/pay", async (request, reply) => {
  const orderId = request.body.orderId;
  const dbClient = await pool.connect();
  try {
    await dbClient.query("BEGIN");
    await dbClient.query(
      `UPDATE orders
      SET status = 'paid'
      WHERE id = $1`,
      [orderId],
    );
    await dbClient.query("COMMIT");
  } catch (error) {
    console.log(error.message);
    await dbClient.query("ROLLBACK");
  } finally {
    dbClient.release();
  }
});

try {
  await app.listen({ port: 3000 });
  console.log("Server running on port 3000");
} catch (err) {
  console.log(err);
  process.exit(1);
}
