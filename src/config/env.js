import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: Number(process.env.PORT) || 3000,
  db: {
    host: String(process.env.DB_HOST || "127.0.0.1"),
    port: Number(process.env.DB_PORT) || 5432,
    user: String(process.env.DB_USER || "postgres"),
    password: String(
      process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : "",
    ),
    database: String(process.env.DB_NAME || "flash_sale"),
  },
  redisUrl: process.env.REDIS_URL,
  redis: {
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT) || 6379,
  },
};
