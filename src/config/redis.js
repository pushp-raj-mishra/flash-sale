import { createClient } from "redis";
import { config } from "./env.js";

const rd_client = createClient({
  url: config.redisUrl,
});

rd_client.on("error", (error) => {
  console.error("Redis Client Error:", error);
});

export { rd_client };
