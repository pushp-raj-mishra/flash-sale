import { Worker } from "bullmq";
import pool from "../config/db.js";
import { expirationQueue } from "../infra/queue.js";
import { reserveTicketAndCreateOrder } from "../repositories/ticketRepo.js";
import { rd_client } from "../config/redis.js";

const worker = new Worker(
  "ticket-orders",
  async (job) => {
    const { userId, eventId, quantity } = job.data;

    console.log(`Processing order for user ${userId}, quantity: ${quantity}`);
    const client = await pool.connect();

    try {
      await client.query(`BEGIN`);
      const { orderId } = await reserveTicketAndCreateOrder(
        eventId,
        userId,
        quantity,
        client,
      );

      await expirationQueue.add(
        "check-expiration",
        {
          orderId: orderId,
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
      console.error(error);
      await client.query(`ROLLBACK`);
      throw error;
    } finally {
      client.release();
    }
  },
  { connection: rd_client },
);

worker.on("failed", (job, err) => {
  console.error(`🚨 [DLQ Alert] JOB: ${job.id} failed`);
  console.error(
    `User: ${job.data.userId} lost their spot. Error: ${err.message}`,
  );
});
