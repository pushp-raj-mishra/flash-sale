export async function reserveTicketAndCreateOrder(
  eventId,
  userId,
  quantity,
  dbClient,
) {
  //lock the tickets
  const result = await dbClient.query(
    `
    SELECT id
    FROM tickets
    WHERE is_available = true AND event_id = $1
    LIMIT $2
    FOR UPDATE
    SKIP LOCKED
    `,
    [eventId, quantity],
  );

  if (result.rows.length < quantity) {
    throw new Error("Not enough tickets actually available in database");
  }

  const ticketIds = result.rows.map((row) => row.id);

  // insert order. pay special attention to types
  const orderResult = await dbClient.query(
    `
    INSERT INTO orders
    (buyer_id, event_id, quantity, amount)
    VALUES (
      $1, 
      $2, 
      $3, 
      (SELECT price FROM events WHERE id = $2) * $3::integer
    )
    RETURNING id
    `,
    [userId, eventId, quantity],
  );

  const orderId = orderResult.rows[0].id;

  //update locked tickets
  await dbClient.query(
    `
    UPDATE tickets
    SET buyer_id = $1,
        is_available = false,
        order_id = $2
    WHERE id = ANY($3::int[])
    `,
    [userId, orderId, ticketIds],
  );

  return { orderId, ticketIds };
}
