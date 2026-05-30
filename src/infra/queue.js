import { Queue } from "bullmq";
import { config } from "../config/env.js";

const connection = {
  host: config.redis.host,
  port: config.redis.port,
};

const ticketQueue = new Queue("ticket-orders", { connection });

const expirationQueue = new Queue("expiration-orders", { connection });

export { ticketQueue, expirationQueue };
