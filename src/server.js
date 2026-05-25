import Fastify from "fastify";
import pool from "./db.js";
import { rd_client } from "./redis.js";
import { ticketQueue } from "./queue.js";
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
  await ticketQueue.add("process-order", {
    userId: request.body.userId,
  });
  return {
    success: true,
    message: "You are in the queue. Order Processing",
  };
});

try {
  await app.listen({ port: 3000 });
  console.log("Server running on port 3000");
} catch (err) {
  console.log(err);
  process.exit(1);
}
