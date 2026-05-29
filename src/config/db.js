import pg from "pg";
import { config } from "./env.js";

const { Pool } = pg;

const pool = new Pool({
  user: config.db.user,
  host: config.db.host,
  database: config.db.database,
  password: config.db.password,
  port: config.db.password,
  max: 20,
  idleTimeoutMillis: 30000,
});

export default pool;
