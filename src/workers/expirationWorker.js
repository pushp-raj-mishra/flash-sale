import { Worker } from "bullmq";
import pool from "../config/db.js";
import { config } from "../config/env.js";
import { rd_client } from "../config/redis.js";

const redisClient = await rd_client.connect();

const worker = new Worker(
  "expiration-orders",
  async (job) => {
    const { orderId, eventId } = job.data;
    const dbClient = await pool.connect();

    try {
      await dbClient.query("BEGIN");

      const result = await dbClient.query(
        `
        SELECT status
        FROM orders
        WHERE id = $1
        FOR UPDATE
        `,
        [orderId],
      );

      if (result.rows.length > 0 && result.rows[0].status !== "paid") {
        console.log(`rolling back order: ${orderId}`);

        await dbClient.query(
          `
          UPDATE orders
          SET status = 'expired'
          WHERE id = $1
          `,
          [orderId],
        );

        const releasedTickets = await dbClient.query(
          `
          UPDATE tickets
          SET is_available = true, buyer_id = NULL, order_id = NULL
          WHERE order_id = $1
          RETURNING id
          `,
          [orderId],
        );

        if (releasedTickets.rowCount > 0) {
          await redisClient.incrBy(
            `event:${eventId}:available_tickets`,
            releasedTickets.rowCount,
          );
        }
      }

      await dbClient.query("COMMIT");
    } catch (error) {
      await dbClient.query("ROLLBACK");
      console.error("Expiration logic error:", error.message);
      throw error;
    } finally {
      dbClient.release();
    }
  },
  {
    connection: { host: config.redis.host, port: config.redis.port },
  },
);

worker.on("failed", (job, err) => {
  console.error(`🚨 [DLQ ALERT] JOB: ${job.id} failed`);
  console.error(`Order: ${job.data.orderId} was lost. Error: ${err.message}`);
});
