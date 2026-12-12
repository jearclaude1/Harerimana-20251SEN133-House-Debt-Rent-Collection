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

// GET maintenance requests visible to the authenticated role.
router.get(
  "/",
  authorizeRoles("ADMIN", "LANDLORD", "TENANT"),
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      connection = await getPool().getConnection();

      const role = req.user!.role;
      let sql = `
        SELECT DISTINCT mr.*
        FROM MAINTENANCE_REQUESTS mr
      `;
      const binds: Record<string, number> = {};

      if (role === "LANDLORD") {
        if (!req.user!.landlordId) {
          res.status(403).json({
            success: false,
            message: "This account is not linked to a landlord record.",
          });
          return;
        }

        sql += `
          INNER JOIN UNITS u ON u.UNIT_ID = mr.UNIT_ID
          INNER JOIN PROPERTIES p ON p.PROPERTY_ID = u.PROPERTY_ID
          WHERE p.LANDLORD_ID = :landlordId
        `;
        binds.landlordId = req.user!.landlordId;
      } else if (role === "TENANT") {
        if (!req.user!.tenantId) {
          res.status(403).json({
            success: false,
            message: "This account is not linked to a tenant record.",
          });
          return;
        }

        sql += `
          INNER JOIN UNITS u ON u.UNIT_ID = mr.UNIT_ID
          INNER JOIN TENANCIES te ON te.UNIT_ID = u.UNIT_ID
          INNER JOIN TENANCY_TENANTS tt ON tt.TENANCY_ID = te.TENANCY_ID
          WHERE tt.TENANT_ID = :tenantId
        `;
        binds.tenantId = req.user!.tenantId;
      }

      sql += " ORDER BY mr.MAINTENANCE_ID DESC FETCH FIRST 200 ROWS ONLY";

      const result = await connection.execute(sql, binds, {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
      });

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
        message: "Unable to retrieve maintenance requests.",
      });
    } finally {
      if (connection) {
        await connection.close();
      }
    }
  }
);

export default router;
