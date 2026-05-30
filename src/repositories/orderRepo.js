export async function markOrderAsPaid(orderId, dbClient) {
  const result = await dbClient.query(
    `
        UPDATE orders
        SET status = 'paid'
        WHERE id = $1 AND status = 'pending'
        RETURNING id`,
    [orderId],
  );
  return result.rows[0];
}
