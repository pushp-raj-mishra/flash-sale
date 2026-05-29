import { Worker } from "bullmq";
import pool from "./config/db.js";
import { config } from "./config/env.js";
import { expirationQueue } from "./queue.js";

const worker = new Worker(
  "ticket-orders",
  async (job) => {
    const userId = job.data.userId;
    const eventId = job.data.eventId;

    console.log(`Processing order for user ${userId}`);
    const client = await pool.connect();
    try {
      await client.query(`BEGIN`);
      const result = await client.query(
        `
        SELECT id
        FROM tickets
        WHERE is_available = true AND event_id = $1
        LIMIT 1
        FOR UPDATE
        SKIP LOCKED`,
        [eventId],
      );
      if (result.rows.length === 0) {
        throw new Error("No Tickets");
      }
      const ticket = result.rows[0].id;
      await client.query(
        `
        UPDATE tickets
        SET buyer_id = $1,
        is_available = false
        WHERE id = $2`,
        [userId, ticket],
      );
      const orderResult = await client.query(
        `
        INSERT INTO orders
        (ticket_id, buyer_id) VALUES
        ($1, $2)
        RETURNING id
        `,
        [ticket, userId],
      );
      const orderId = orderResult.rows[0].id;
      await expirationQueue.add(
        "check-expiration",
        {
          orderId: orderId,
          ticketId: ticket,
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
