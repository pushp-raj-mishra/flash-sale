import { Worker } from "bullmq";
import pool from "./db.js";

const worker = new Worker(
  "ticket-orders",
  async (job) => {
    const userId = job.data.userId;
    console.log(`Processing order for user ${userId}`);
    const client = await pool.connect();
    try {
      await client.query(`BEGIN`);
      const result = await client.query(`
        SELECT id
        FROM tickets
        WHERE is_available = true
        LIMIT 1
        FOR UPDATE
        SKIP LOCKED`);
      if (result.rows.length === 0) {
        throw new Error("No Tickets");
      }
      const ticket = result.rows[0].id;
      await client.query(
        `
        UPDATE tickets
        SET user_id = $1,
        is_available = false
        WHERE id = $2`,
        [userId, ticket],
      );
      await client.query(
        `
        INSERT INTO orders
        (user_id, ticket_id) VALUES
        ($1, $2)
        `,
        [userId, ticket],
      );
      await client.query(`COMMIT`);
      console.log("ORDER COMPLETED SUCCESSFULLY...");
    } catch (error) {
      console.log(error);
      await client.query(`ROLLBACK`);
    } finally {
      client.release();
    }
  },
  { connection: { host: "127.0.0.1", port: 6379 } },
);
