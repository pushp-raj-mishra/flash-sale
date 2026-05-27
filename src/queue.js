import { Queue } from "bullmq";

const ticketQueue = new Queue("ticket-orders", {
  connection: {
    host: "127.0.0.1",
    port: 6379,
  },
});

const expirationQueue = new Queue("expiration-orders", {
  connection: {
    host: "127.0.0.1",
    port: 6379,
  },
});

export { ticketQueue, expirationQueue };
