import { Router, Request, Response } from "express";
import oracledb from "oracledb";
import { getPool } from "../config/db.js";
import {
  authenticateToken,
  authorizeRoles,
  AuthenticatedRequest,
} from "../middleware/auth.js";

const router = Router();

router.use(authenticateToken);
// GET all extension_requests records
router.get("/", async (_req: Request, res: Response) => {
  let connection: oracledb.Connection | undefined;

  try {
    connection = await getPool().getConnection();

    const result = await connection.execute(
      `SELECT *
       FROM EXTENSION_REQUESTS
       FETCH FIRST 200 ROWS ONLY`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json({
      success: true,
      count: result.rows?.length ?? 0,
      rows: result.rows ?? [],
      extension_requests: result.rows ?? [],
    });
  } catch (error) {
    console.error("EXTENSION_REQUESTS API error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve extension_requests records.",
    });
  } finally {
    if (connection) {
      await connection.close();
    }
  }
});

export default router;
