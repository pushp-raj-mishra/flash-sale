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
import { verifyUserLogin } from "./repositories/authRepo.js";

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

  app.decorate("redis", rd_client);
  app.decorate("db", pool);

  app.decorate("authenticate", async function (request, reply) {
    try {
      await request.jwtVerify(); // this will attach the payload to request.user
    } catch (err) {
      reply.code(401).send({
        success: false,
        message: "Unauthorized: Invalid or missing token",
      });
    }
  });

  app.decorate("authorize", function (allowedRole) {
    return async function (request, reply) {
      const userRole = request.user.role; //here we use the request.user populated by auth
      if (!allowedRole.includes(userRole)) {
        reply.code(403).send({
          success: false,
          message: "Forbidden",
        });
      }
    };
  });

  app.post("/login", async (request, reply) => {
    const { username, password } = request.body;

    const user = await verifyUserLogin(username, password, app.db);

    if (!user) {
      return reply
        .code(401)
        .send({ success: false, message: "Invalid credentials" });
    }

    //if user exists then we sign and return the token
    const token = app.jwt.sign({
      userId: user.id,
      role: user.role,
    });

    return { success: true, token, role: user.role };
  });

  app.get(
    "/my-tickets",
    { preHandler: [app.authenticate, app.authorize(["buyer"])] },
    async (request, reply) => {
      const userId = request.user.userId;
      const result = await app.db.query(
        `
      SELECT id, event_id
      FROM tickets
      WHERE buyer_id = $1`,
        [userId],
      );
      return { success: true, tickets: result.rows };
    },
  );

  app.get(
    "/seller/dashboard",
    {
      preHandler: [app.authenticate, app.authorize(["seller"])],
    },
    async (request, reply) => {
      const sellerId = request.user.userId;

      const result = await app.db.query(
        `
        SELECT id, name, total_tickets
        FROM events WHERE seller_id = $1`,
        [sellerId],
      );
      return { success: true, events: result.rows };
    },
  );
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
