import Fastify from "fastify";
import pool from "./config/db.js";
import { config } from "./config/env.js";
import { rd_client } from "./config/redis.js";
import { processPayment } from "./services/paymentService.js";
import { queueTicketPurchase } from "./services/ticketService.js";
import jwt from "@fastify/jwt";
import cookie from "@fastify/cookie";
import dotenv from "dotenv";
import {
  serializerCompiler,
  validatorCompiler,
  ZodTypeProvider,
} from "fastify-type-provider-zod";
import { buyTicket } from "./schemas/index.js";

dotenv.config();

const app = Fastify().withTypeProvider();
app.setValidatorCompiler(validatorCompiler);
app.setSerializerCompiler(serializerCompiler);
await app.register(cookie);
await app.register(jwt, {
  secret: process.env.JWT_SECRET,
});

const redisClient = await rd_client.connect();

app.post("/buy-ticket", { schema: buyTicket }, async (request, reply) => {
  const ip = request.ip;
  const userId = request.body.userId;
  const eventId = request.body.eventId;
  return await queueTicketPurchase(ip, userId, eventId, redisClient);
});

app.post("/pay", async (request, reply) => {
  const orderId = request.body.orderId;
  const idempotencyKey = request.headers["idempotency-key"];
  return await processPayment(orderId, idempotencyKey, redisClient, pool);
});

try {
  await app.listen({ port: config.port });
  console.log(`Server running on port: ${config.port}`);
} catch (err) {
  console.log(err);
  process.exit(1);
}
