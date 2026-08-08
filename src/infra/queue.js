import { Queue } from "bullmq";
import { rd_client } from "../config/redis.js";

const ticketQueue = new Queue("ticket-orders", {
  connection: rd_client,
});

const expirationQueue = new Queue("expiration-orders", {
  connection: rd_client,
});

export { ticketQueue, expirationQueue };
