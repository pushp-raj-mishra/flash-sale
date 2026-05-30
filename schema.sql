
CREATE TABLE users(
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN('seller', 'buyer'))
);


CREATE TABLE events(
    id SERIAL PRIMARY KEY,
    seller_id INTEGER NOT NULL REFERENCES users(id),
    name VARCHAR(255) NOT NULL,
    total_tickets INTEGER NOT NULL
);

CREATE TABLE tickets(
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id),
    buyer_id INTEGER REFERENCES users(id),
    is_available BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE orders(
    id SERIAL PRIMARY KEY,
    ticket_id INTEGER NOT NULL REFERENCES tickets(id),
    buyer_id INTEGER NOT NULL REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


INSERT INTO users (username, role) VALUES ('seller_1', 'seller');
INSERT INTO events (seller_id, name, total_tickets) VALUES (1, 'Concert', 50);

INSERT INTO tickets (event_id, buyer_id, is_available)
SELECT 1, NULL, TRUE FROM generate_series(1,50);