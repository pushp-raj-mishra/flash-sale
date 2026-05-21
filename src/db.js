import pg from "pg";
const { Pool } = pg;

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "flash_sale",
  password: "",
  port: 5432,
  max: 20,
  idleTimeoutMillis: 30000,
});

export default pool;
