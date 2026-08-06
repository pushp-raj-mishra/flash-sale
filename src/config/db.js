import pg from "pg";
import { config } from "./env.js";

const { Pool } = pg;

const poolConfig = {
  user: String(config.db.user),
  host: String(config.db.host),
  database: String(config.db.database),
  port: Number(config.db.port),
  max: 20,
  idleTimeoutMillis: 30000,
};

if (config.db.password && config.db.password.trim() !== "") {
  poolConfig.password = String(config.db.password);
}

const pool = new Pool(poolConfig);

export default pool;
