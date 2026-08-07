import { buildApp } from "./app.js";
import { config } from "./config/env.js";

const app = await buildApp();

await app.listen({
  port: config.port,
});

console.log(`Running on ${config.port}`);
