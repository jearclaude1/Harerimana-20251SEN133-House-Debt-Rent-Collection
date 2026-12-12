
import { Router, Response } from "express";
import oracledb from "oracledb";
import { getPool } from "../config/db.js";
import {
  authenticateToken,
  authorizeRoles,
  AuthenticatedRequest,
} from "../middleware/auth.js";

const router = Router();

router.use(authenticateToken);

// GET tenancy records
router.get(
  "/",
  authorizeRoles("ADMIN", "LANDLORD"),
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      connection = await getPool().getConnection();

      const isAdmin = req.user!.role === "ADMIN";

      const result = await connection.execute(
        isAdmin
          ? `SELECT te.*
             FROM TENANCIES te
             ORDER BY te.TENANCY_ID
             FETCH FIRST 200 ROWS ONLY`
          : `SELECT te.*
             FROM TENANCIES te
             INNER JOIN UNITS u
               ON u.UNIT_ID = te.UNIT_ID
             INNER JOIN PROPERTIES p
               ON p.PROPERTY_ID = u.PROPERTY_ID
             WHERE p.LANDLORD_ID = :landlordId
             ORDER BY te.TENANCY_ID
             FETCH FIRST 200 ROWS ONLY`,
        isAdmin
          ? []
          : { landlordId: req.user!.landlordId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const tenancies = result.rows ?? [];

      res.json({
        success: true,
        count: tenancies.length,
        rows: tenancies,
        tenancies,
      });
    } catch (error) {
      console.error("TENANCIES API error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to retrieve tenancies records.",
      });
    } finally {
      if (connection) {
        await connection.close();
      }
    }
  }
);

export default router;
