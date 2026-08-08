import { ticketQueue } from "../infra/queue.js";

export async function queueTicketPurchase(
  ip,
  userId,
  eventId,
  quantity,
  redisClient,
) {
  // Rate Limiting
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

  // Atomic lua script for quantity
  // It checks if available >= requested. If true, subtracts and returns new count.
  // If false, returns -1.
  const luaScript = `
    local available = tonumber(redis.call('get', KEYS[1]) or 0)
    local requested = tonumber(ARGV[1])
    if available >= requested then
      return redis.call('decrby', KEYS[1], requested)
    else
      return -1
    end
  `;

  const currentCount = await redisClient.eval(
    luaScript,
    1,
    `event:${eventId}:available_tickets`,
    quantity,
  );

  if (currentCount === -1) {
    return {
      success: false,
      reason: "Not enough tickets available",
    };
  }

  // Adding the order to queue
  await ticketQueue.add(
    "process-order",
    {
      userId: userId,
      eventId: eventId,
      quantity: quantity,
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
