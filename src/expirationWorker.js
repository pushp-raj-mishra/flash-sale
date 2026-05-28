import { Worker } from "bullmq";
import pool from "./db.js";
import { rd_client } from "./redis.js";

const redisClient = await rd_client.connect();

const worker = new Worker(
  "expiration-orders",
  async (job) => {
    const { orderId, ticketId, eventId } = job.data;
    const dbClient = await pool.connect();
    try {
      await dbClient.query("BEGIN");
      const result = await dbClient.query(
        `SELECT status
        FROM orders
        WHERE id = $1 
        FOR UPDATE`,
        [orderId],
      );
      if (result.rows[0].status != "paid") {
        console.log(`rolling back order: ${orderId}`);
        await dbClient.query(
          `UPDATE orders
            SET status = 'expired' WHERE id = $1`,
          [orderId],
        );
        await dbClient.query(
          `UPDATE tickets
            SET is_available = true, buyer_id = NULL
            WHERE id = $1`,
          [ticketId],
        );
        await redisClient.incr(`event:${eventId}:available_tickets`);
      }
      await dbClient.query("COMMIT");
    } catch (error) {
      await dbClient.query("ROLLBACK");
      console.log(error.message);
      throw error;
    } finally {
      dbClient.release();
    }
  },
  {
    connection: { host: "127.0.0.1", port: 6379 },
  },
);

worker.on("failed", (job, err) => {
  console.error(`DLQ Alert JOB: ${job.id} failed`);
  console.error(
    `user: ${job.data.userId} lost their spot. Error: ${err.message}`,
  );
});
