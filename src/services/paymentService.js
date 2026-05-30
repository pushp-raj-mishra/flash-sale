import { markOrderAsPaid } from "../repositories/orderRepo.js";

export async function processPayment(
  orderId,
  idempotencyKey,
  redisClient,
  dbPool,
) {
  if (!idempotencyKey) {
    return {
      success: false,
      reason: "Missing idempotency key",
    };
  }
  const isProcessed = await redisClient.get(`idempotency:${idempotencyKey}`);
  if (isProcessed) {
    return {
      success: true,
      message: "payment already processed(idempotent)",
    };
  }
  const dbClient = await dbPool.connect();
  try {
    await dbClient.query("BEGIN");
    const resultRow = await markOrderAsPaid(orderId, dbClient);
    if (!resultRow) {
      throw new Error("Your cart expired");
    }
    await dbClient.query("COMMIT");
    await redisClient.setEx(`idempotency:${idempotencyKey}`, 86400, "done");

    return { success: true, message: "payment successful" };
  } catch (error) {
    console.log(error.message);
    await dbClient.query("ROLLBACK");
    return { success: false, reason: error.message };
  } finally {
    dbClient.release();
  }
}
