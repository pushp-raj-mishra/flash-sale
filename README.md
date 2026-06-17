# Flash Sale Ticket System

A high-concurrency ticket purchasing system built with Node.js, Fastify, PostgreSQL, and Redis. It uses a queue-based architecture to handle sudden bursts of traffic during flash sales while ensuring data consistency and inventory integrity.

## Architecture Highlights

- **Fastify**: High-performance web framework for the API layer.
- **Redis Counter**: Atomic decrement for immediate "Sold Out" feedback.
- **BullMQ**: Distributed job queue for asynchronous order processing.
- **PostgreSQL**: Transactional storage with `FOR UPDATE SKIP LOCKED` for concurrent seat reservation.
- **Idempotency**: Redis-backed idempotency for payment processing.
- **Expiration Worker**: Background worker to release tickets if orders aren't paid within the timeout (15s).

## Project Structure

```text
├── src/
│   ├── config/          # Database, Redis, and Environment config
│   ├── infra/           # Queue definitions (BullMQ)
│   ├── repositories/    # Database access layer
│   ├── services/        # Business logic
│   ├── workers/         # Background job consumers (Order & Expiration)
│   └── server.js        # Entry point
├── schema.sql           # Database schema
└── package.json
```

## Setup

### Prerequisites
- Node.js (v18+)
- PostgreSQL
- Redis

### Installation

1. Clone the repository.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up the database:
   ```bash
   psql -d your_db -f schema.sql
   ```
4. Configure environment variables in a `.env` file:
   ```env
   PORT=3000
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=your_user
   DB_PASSWORD=your_password
   DB_NAME=flash_sale
   REDIS_URL=redis://localhost:6379
   REDIS_HOST=localhost
   REDIS_PORT=6379
   JWT_SECRET=your_secret
   ```

### Running the System

1. Start the API server:
   ```bash
   node src/server.js
   ```
2. Start the workers (in separate terminals):
   ```bash
   node src/workers/worker.js
   node src/workers/expirationWorker.js
   ```

## Key API Endpoints

- `POST /buy-ticket`: Entry point for purchasing. Adds user to the processing queue.
- `POST /pay`: Processes payment for a reserved ticket. Requires an `idempotency-key` header.

## Concurrency Features

- **Rate Limiting**: IP-based rate limiting in Redis (10 requests per 5 seconds).
- **Atomic Inventory**: Redis `DECR` ensures we never oversell in the cache.
- **Row Locking**: Postgres `SKIP LOCKED` avoids deadlocks and contention on high-traffic events.

## Future Roadmap

To move this system towards a production-ready application, the following features are planned:

- **Authentication & Security**:
    - Implement JWT-based login/signup flows.
    - Add Password Hashing (bcrypt) and secure session management.
- **Authorization**:
    - Role-based Access Control (RBAC) to separate `seller` and `buyer` capabilities.
- **Request Validation**:
    - Implement Fastify JSON Schema validation for all endpoints to catch malformed data early.
- **Error Handling**:
    - Centralize error handling using custom error classes (`AppError`, `BadRequestError`, etc.) to provide consistent API responses.
- **Frontend Integration**:
    - **Event Discovery**: Endpoints to list active and upcoming flash sales.
    - **User Profile**: Track purchased tickets and order history.
    - **Real-time Updates**: Integrate Socket.io or Server-Sent Events (SSE) to notify users when their queued order is processed or expired.
- **Observability**:
    - Replace console logs with structured logging (Pino).
    - Add Prometheus metrics for queue depth and request latency.

