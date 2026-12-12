
import oracledb from "oracledb";
import dotenv from "dotenv";

dotenv.config();

let pool: oracledb.Pool;

export async function connectDatabase(): Promise<void> {
  try {
    pool = await oracledb.createPool({
      user: process.env.ORACLE_USER,
      password: process.env.ORACLE_PASSWORD,
      connectString: process.env.ORACLE_CONNECT_STRING,
      poolMin: 1,
      poolMax: 5,
      poolIncrement: 1,
    });

    console.log("Oracle Database connected successfully!");
  } catch (error) {
    console.error("Oracle Database connection failed:", error);
    throw error;
  }
}

export function getPool(): oracledb.Pool {
  if (!pool) {
    throw new Error("Database connection pool is not initialized.");
  }

  return pool;
}