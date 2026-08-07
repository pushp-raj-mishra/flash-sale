import { success } from "zod";
import { ticketQueue } from "../infra/queue.js";

export async function queueTicketPurchase(
  ip,
  userId,
  eventId,
  quantity,
  redisClient,
) {
  const requests = await redisClient.incr(`rate_limit:${ip}`);
  if (requests === 1) {
    await redisClient.expire(`rate_limit:${ip}`, 10);
  } else if (requests > 5) {
    return {
      success: false,
      reason: "Too many requests",
      rateLimited: true,
    };
  }
  //how will i deal with this now as quantity is involved, i can't use atomic operations
  //lua script for atomic operation involving subtracting quantity

  if (quantity != 1)
    return {
      success: false,
      reason: "Quantity support not implemented yet",
    };
  const current_count = await redisClient.decr(
    `event:${eventId}:available_tickets`,
  );
  if (current_count < 0) {
    await redisClient.incr(`event:${eventId}:available_tickets`);
    return {
      success: false,
      reason: "Sold Out",
    };
  }
  await ticketQueue.add(
    "process-order",
    {
      userId: userId,
      eventId: eventId,
    },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 1000,
      },
    },
  );
  return {
    success: true,
    message: "You are in the queue. Order Processing",
  };
}
