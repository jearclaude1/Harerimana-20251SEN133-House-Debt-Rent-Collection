import { Router, Request, Response } from "express";
import oracledb from "oracledb";
import { getPool } from "../config/db.js";

const router = Router();

// GET all maintenance_requests records
router.get("/", async (_req: Request, res: Response) => {
  let connection: oracledb.Connection | undefined;

  try {
    connection = await getPool().getConnection();

    const result = await connection.execute(
      `SELECT *
       FROM MAINTENANCE_REQUESTS
       FETCH FIRST 200 ROWS ONLY`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json({
      success: true,
      count: result.rows?.length ?? 0,
      rows: result.rows ?? [],
      maintenance_requests: result.rows ?? [],
    });
  } catch (error) {
    console.error("MAINTENANCE_REQUESTS API error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve maintenance_requests records.",
    });
  } finally {
    if (connection) {
      await connection.close();
    }
  }
});

export default router;
