INSERT INTO users(username,password_hash,role)
VALUES
('seller_1','$2b$10$wT.f/VqZ4I6aMwQzO55EueU68qXqT44I4G6T8ZJ1oXQ6I5hO4V.W6','seller'),

('buyer_1','$2b$10$wT.f/VqZ4I6aMwQzO55EueU68qXqT44I4G6T8ZJ1oXQ6I5hO4V.W6','buyer'),

('buyer_2','$2b$10$wT.f/VqZ4I6aMwQzO55EueU68qXqT44I4G6T8ZJ1oXQ6I5hO4V.W6','buyer'),

('buyer_3','$2b$10$wT.f/VqZ4I6aMwQzO55EueU68qXqT44I4G6T8ZJ1oXQ6I5hO4V.W6','buyer');


INSERT INTO events
(
    seller_id,
    name,
    description,
    price,
    total_tickets,
    start_time
)
VALUES
(
    1,
    'Arijit Singh',
    'VIP Early Bird',
    1499.50,
    50,
    NOW()+INTERVAL '1 day'
);

INSERT INTO tickets(event_id)
SELECT 1
FROM generate_series(1,50);