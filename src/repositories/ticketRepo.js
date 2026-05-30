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

  await dbClient.query(
    `
        UPDATE tickets
        SET buyer_id = $1,
        is_available = false
        WHERE id = $2`,
    [userId, ticketId],
  );
  const orderResult = await dbClient.query(
    `
        INSERT INTO orders
        (ticket_id, buyer_id) VALUES
        ($1, $2)
        RETURNING id
        `,
    [ticketId, userId],
  );
  const orderId = orderResult.rows[0].id;

  return { orderId, ticketId };
}
