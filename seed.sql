INSERT INTO users(username,password_hash,role)
VALUES
('seller_1','$2a$12$PaocKc6gyuHh1Cj2dNFW8e4dTsdkbr1WzOXxaSsg70GAn4s3Mx.Zq','seller'),

('buyer_1','$2a$12$PaocKc6gyuHh1Cj2dNFW8e4dTsdkbr1WzOXxaSsg70GAn4s3Mx.Zq','buyer'),

('buyer_2','$2a$12$PaocKc6gyuHh1Cj2dNFW8e4dTsdkbr1WzOXxaSsg70GAn4s3Mx.Zq','buyer'),

('buyer_3','$2a$12$PaocKc6gyuHh1Cj2dNFW8e4dTsdkbr1WzOXxaSsg70GAn4s3Mx.Zq','buyer');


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