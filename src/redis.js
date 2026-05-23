import { createClient } from "redis";

const rd_client = createClient({
  url: "redis://localhost:6379",
});

rd_client.on("error", (error) => {
  console.error("Redis Client Error:", error);
});

export { rd_client };
