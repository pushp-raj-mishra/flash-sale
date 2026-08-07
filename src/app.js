import Fastify from "fastify";
import jwt from "@fastify/jwt";
import cookie from "@fastify/cookie";
import dotenv from "dotenv";

import {
  serializerCompiler,
  validatorCompiler,
} from "fastify-type-provider-zod";

import pool from "./config/db.js";
import { rd_client } from "./config/redis.js";

import { queueTicketPurchase } from "./services/ticketService.js";
import { processPayment } from "./services/paymentService.js";

import { buyTicket } from "./schemas/index.js";

dotenv.config();

export async function buildApp() {
  const app = Fastify();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(cookie);

  await app.register(jwt, {
    secret: process.env.JWT_SECRET,
  });

  const redisClient = await rd_client.connect();

  app.decorate("redis", redisClient);
  app.decorate("db", pool);

  app.post("/buy-ticket", { schema: buyTicket }, async (request) => {
    const { userId, eventId, quantity } = request.body;

    return queueTicketPurchase(
      request.ip,
      userId,
      eventId,
      quantity,
      app.redis,
    );
  });

  app.post("/pay", async (request) => {
    return processPayment(
      request.body.orderId,
      request.headers["idempotency-key"],
      app.redis,
      app.db,
    );
  });

  return app;
}
