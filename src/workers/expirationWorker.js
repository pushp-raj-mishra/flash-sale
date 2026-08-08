import { Worker } from "bullmq";
import pool from "../config/db.js";
import { rd_client } from "../config/redis.js";

const redisClient = rd_client;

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
        console.log(`Rolling back order: ${orderId}`);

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
        //add the expired amount of tickets back to redis
        if (releasedTickets.rowCount > 0) {
          await redisClient.incrby(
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
  { connection: redisClient },
);

worker.on("failed", (job, err) => {
  console.error(`🚨 [DLQ ALERT] JOB: ${job.id} failed`);
  console.error(`Order: ${job.data.orderId} was lost. Error: ${err.message}`);
});
