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

// GET all landlords records
router.get(
  "/",
  authorizeRoles("ADMIN", "LANDLORD"),
  async (req: AuthenticatedRequest, res: Response)=> {
  let connection: oracledb.Connection | undefined;

  try {
    connection = await getPool().getConnection();

    const isAdmin = req.user!.role === "ADMIN";
    const result = await connection.execute(
      isAdmin
        ? `SELECT *
           FROM LANDLORDS
           FETCH FIRST 200 ROWS ONLY`
        : `SELECT *
           FROM LANDLORDS
           WHERE LANDLORD_ID = :landlordId
           FETCH FIRST 200 ROWS ONLY`,
      isAdmin ? [] : { landlordId: req.user!.landlordId },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json({
      success: true,
      count: result.rows?.length ?? 0,
      rows: result.rows ?? [],
      landlords: result.rows ?? [],
    });
  } catch (error) {
    console.error("LANDLORDS API error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve landlords records.",
    });
  } finally {
    if (connection) {
      await connection.close();
    }
  }
});

export default router;
