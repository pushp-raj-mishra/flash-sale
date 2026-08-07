export async function reserveTicketAndCreateOrder(eventId, userId, dbClient) {
  const result = await dbClient.query(
    `
        SELECT id
        FROM tickets
        WHERE is_available = true AND event_id = $1
        LIMIT 1
        FOR UPDATE
        SKIP LOCKED`,
    [eventId],
  );

  if (result.rows.length === 0) {
    throw new Error("No Tickets");
  }

  const ticketId = result.rows[0].id;

  const orderResult = await dbClient.query(
    `
        INSERT INTO orders
        (buyer_id, event_id, quantity)
        VALUES ($1, $2, 1)
        RETURNING id
        `,
    [userId, eventId],
  );

  const orderId = orderResult.rows[0].id;

  await dbClient.query(
    `
        UPDATE tickets
        SET buyer_id = $1,
            is_available = false,
            order_id = $2
        WHERE id = $3
        `,
    [userId, orderId, ticketId],
  );

  return { orderId, ticketId };
}
