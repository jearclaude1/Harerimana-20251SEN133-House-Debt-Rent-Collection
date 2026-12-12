import { Router, Request, Response } from "express";
import oracledb from "oracledb";
import { getPool } from "../config/db.js";
import { 
  authenticateToken,
  authorizeRoles,
  AuthenticatedRequest
  } from "../middleware/auth.js";

const router = Router();

router.use(authenticateToken);
// GET all tenancy_tenants records
router.get(
  "/",
  authorizeRoles("ADMIN", "LANDLORD"),
  async (req: AuthenticatedRequest, res: Response) => {
  let connection: oracledb.Connection | undefined;

  try {
    connection = await getPool().getConnection();

    const result = await connection.execute(
      `SELECT *
       FROM TENANCY_TENANTS
       FETCH FIRST 200 ROWS ONLY`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json({
      success: true,
      count: result.rows?.length ?? 0,
      rows: result.rows ?? [],
      tenancy_tenants: result.rows ?? [],
    });
  } catch (error) {
    console.error("TENANCY_TENANTS API error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve tenancy_tenants records.",
    });
  } finally {
    if (connection) {
      await connection.close();
    }
  }
});

export default router;
