import Redis from "ioredis";
import { config } from "./env.js";

//this option is required by bullMQ
const redisOptions = {
  maxRetriesPerRequest: null,
};

// Properly pass options whether using a URL string or Host/Port
const rd_client = config.redisUrl
  ? new Redis(config.redisUrl, redisOptions)
  : new Redis({
      host: config.redis.host,
      port: config.redis.port,
      ...redisOptions,
    });

rd_client.on("error", (error) => {
  console.error("Redis Client Error:", error);
});

export { rd_client };
