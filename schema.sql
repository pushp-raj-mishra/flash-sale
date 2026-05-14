CREATE TABLE tickets (
    id SERIAL PRIMARY KEY,
    user_id INTEGER,
    is_available BOOLEAN DEFAULT TRUE
);

INSERT INTO tickets (user_id, is_available) 
values 
(null, true),
(null, true),
(null, true),
(null, true),
(null, true),
(null, true),
(null, true),
(null, true),
(null, true),
(null, true);