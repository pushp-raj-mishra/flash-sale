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
      const result = await dbClient.query(
        `SELECT status
        FROM orders
        WHERE id = $1`,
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
    } catch (error) {
      console.log(error.message);
    } finally {
      dbClient.release();
    }
  },
  {
    connection: { host: "127.0.0.1", port: 6379 },
  },
);
