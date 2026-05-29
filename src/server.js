import Fastify from "fastify";
import pool from "./config/db.js";
import { config } from "./config/env.js";
import { rd_client } from "./config/redis.js";
import { ticketQueue } from "./queue.js";
const app = Fastify();

const redisClient = await rd_client.connect();

app.post("/buy-ticket", async (request, reply) => {
  const ip = request.ip;
  const requests = await redisClient.incr(`rate_limit:${ip}`);
  if (requests === 1) {
    await redisClient.expire(`rate_limit:${ip}`, 10);
  } else if (requests > 5) {
    return reply.code(429).send({
      success: false,
      reason: "Too many requests",
    });
  }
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
  await ticketQueue.add(
    "process-order",
    {
      userId: userId,
      eventId: eventId,
    },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 1000,
      },
    },
  );
  return {
    success: true,
    message: "You are in the queue. Order Processing",
  };
});

app.post("/pay", async (request, reply) => {
  const orderId = request.body.orderId;
  const idempotencyKey = request.headers["idempotency-key"];
  if (!idempotencyKey) {
    return {
      success: false,
      reason: "Missing idempotency key",
    };
  }
  const isProcessed = await redisClient.get(`idempotency:${idempotencyKey}`);
  if (isProcessed) {
    return {
      success: true,
      message: "payment already processed(idempotent)",
    };
  }
  const dbClient = await pool.connect();
  try {
    await dbClient.query("BEGIN");
    const result = await dbClient.query(
      `UPDATE orders
      SET status = 'paid'
      WHERE id = $1 AND status = 'pending'
      RETURNING id`,
      [orderId],
    );
    if (result.rows.length === 0) {
      throw new Error("Your cart expired");
    }
    await dbClient.query("COMMIT");
    await redisClient.setEx(`idempotency:${idempotencyKey}`, 86400, "done");

    return { success: true, message: "payment successful" };
  } catch (error) {
    console.log(error.message);
    await dbClient.query("ROLLBACK");
    return { success: false, reason: error.message };
  } finally {
    dbClient.release();
  }
});

try {
  await app.listen({ port: config.port });
  console.log(`Server running on port: ${config.port}`);
} catch (err) {
  console.log(err);
  process.exit(1);
}
