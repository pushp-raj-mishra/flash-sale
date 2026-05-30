import { Worker } from "bullmq";
import pool from "../config/db.js";
import { config } from "../config/env.js";
import { expirationQueue } from "../infra/queue.js";
import { reserveTicketAndCreateOrder } from "../repositories/ticketRepo.js";

const worker = new Worker(
  "ticket-orders",
  async (job) => {
    const userId = job.data.userId;
    const eventId = job.data.eventId;

    console.log(`Processing order for user ${userId}`);
    const client = await pool.connect();
    try {
      await client.query(`BEGIN`);
      const { orderId, ticketId } = await reserveTicketAndCreateOrder(
        eventId,
        userId,
        client,
      );
      await expirationQueue.add(
        "check-expiration",
        {
          orderId: orderId,
          ticketId: ticketId,
          eventId: eventId,
        },
        {
          delay: 15000,
          attempts: 3,
          backoff: {
            type: "exponential",
            delay: 1000,
          },
        },
      );
      await client.query(`COMMIT`);
      console.log("ORDER COMPLETED SUCCESSFULLY...");
    } catch (error) {
      console.log(error);
      await client.query(`ROLLBACK`);
      throw error;
    } finally {
      client.release();
    }
  },
  { connection: { host: config.redis.host, port: config.redis.port } },
);

worker.on("failed", (job, err) => {
  console.error(`DLQ Alert JOB: ${job.id} failed`);
  console.error(
    `user: ${job.data.userId} lost their spot. Error: ${err.message}`,
  );
});
