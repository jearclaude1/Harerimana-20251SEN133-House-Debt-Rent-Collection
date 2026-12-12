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

// Return only units the signed-in user is allowed to use in a maintenance request.
router.get(
  "/unit-options",
  authorizeRoles("ADMIN", "LANDLORD", "TENANT"),
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      connection = await getPool().getConnection();
      const role = req.user!.role;
      let sql = `
        SELECT DISTINCT U.UNIT_ID, U.UNIT_NUMBER, P.ADDRESS
        FROM UNITS U
        INNER JOIN PROPERTIES P ON P.PROPERTY_ID = U.PROPERTY_ID
      `;
      const binds: Record<string, number> = {};

      if (role === "LANDLORD") {
        if (!req.user!.landlordId) {
          res.status(403).json({ success: false, message: "This account is not linked to a landlord record." });
          return;
        }
        sql += " WHERE P.LANDLORD_ID = :landlordId";
        binds.landlordId = req.user!.landlordId;
      } else if (role === "TENANT") {
        if (!req.user!.tenantId) {
          res.status(403).json({ success: false, message: "This account is not linked to a tenant record." });
          return;
        }
        sql += `
          INNER JOIN TENANCIES TE ON TE.UNIT_ID = U.UNIT_ID
          INNER JOIN TENANCY_TENANTS TT ON TT.TENANCY_ID = TE.TENANCY_ID
          WHERE TT.TENANT_ID = :tenantId
        `;
        binds.tenantId = req.user!.tenantId;
      }

      sql += " ORDER BY P.ADDRESS, U.UNIT_NUMBER";
      const result = await connection.execute(sql, binds, {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
      });
      res.json({ success: true, count: result.rows?.length ?? 0, rows: result.rows ?? [] });
    } catch (error) {
      console.error("MAINTENANCE unit options error:", error);
      res.status(500).json({ success: false, message: "Unable to load eligible rental units." });
    } finally {
      if (connection) await connection.close();
    }
  }
);

// List maintenance requests. Tenants see their own occupied units; landlords see their properties.
router.get(
  "/",
  authorizeRoles("ADMIN", "LANDLORD", "TENANT"),
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      connection = await getPool().getConnection();
      const role = req.user!.role;
      let sql = `
        SELECT DISTINCT MR.MAINTENANCE_ID, MR.UNIT_ID, MR.REQUEST_DATE,
               MR.DESCRIPTION, MR.PRIORITY, U.UNIT_NUMBER, P.ADDRESS AS PROPERTY_ADDRESS
        FROM MAINTENANCE_REQUESTS MR
        INNER JOIN UNITS U ON U.UNIT_ID = MR.UNIT_ID
        INNER JOIN PROPERTIES P ON P.PROPERTY_ID = U.PROPERTY_ID
      `;
      const binds: Record<string, number> = {};

      if (role === "LANDLORD") {
        if (!req.user!.landlordId) {
          res.status(403).json({ success: false, message: "This account is not linked to a landlord record." });
          return;
        }
        sql += " WHERE P.LANDLORD_ID = :landlordId";
        binds.landlordId = req.user!.landlordId;
      } else if (role === "TENANT") {
        if (!req.user!.tenantId) {
          res.status(403).json({ success: false, message: "This account is not linked to a tenant record." });
          return;
        }
        sql += `
          INNER JOIN TENANCIES TE ON TE.UNIT_ID = U.UNIT_ID
          INNER JOIN TENANCY_TENANTS TT ON TT.TENANCY_ID = TE.TENANCY_ID
          WHERE TT.TENANT_ID = :tenantId
        `;
        binds.tenantId = req.user!.tenantId;
      }

      sql += " ORDER BY MR.MAINTENANCE_ID DESC FETCH FIRST 200 ROWS ONLY";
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
      console.error("MAINTENANCE_REQUESTS API GET error:", error);
      res.status(500).json({ success: false, message: "Unable to retrieve maintenance requests." });
    } finally {
      if (connection) await connection.close();
    }
  }
);

// Tenants submit requests for their own rented units. Landlords/admins may also submit for eligible units.
router.post(
  "/",
  authorizeRoles("ADMIN", "LANDLORD", "TENANT"),
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      const unitId = Number(req.body.unitId);
      const description = typeof req.body.description === "string" ? req.body.description.trim() : "";
      const priority = typeof req.body.priority === "string" ? req.body.priority.trim().toUpperCase() : "";

      if (!Number.isInteger(unitId) || unitId <= 0) {
        res.status(400).json({ success: false, message: "Select a valid rental unit." });
        return;
      }
      if (!description || description.length > 500) {
        res.status(400).json({ success: false, message: "Describe the maintenance problem (maximum 500 characters)." });
        return;
      }
      if (!["LOW", "MEDIUM", "HIGH", "URGENT"].includes(priority)) {
        res.status(400).json({ success: false, message: "Select a valid priority." });
        return;
      }

      connection = await getPool().getConnection();
      const role = req.user!.role;
      let accessSql = "SELECT U.UNIT_ID FROM UNITS U INNER JOIN PROPERTIES P ON P.PROPERTY_ID = U.PROPERTY_ID WHERE U.UNIT_ID = :unitId";
      const binds: Record<string, number> = { unitId };

      if (role === "LANDLORD") {
        accessSql += " AND P.LANDLORD_ID = :landlordId";
        binds.landlordId = Number(req.user!.landlordId);
      } else if (role === "TENANT") {
        accessSql += `
          AND EXISTS (
            SELECT 1 FROM TENANCIES TE
            INNER JOIN TENANCY_TENANTS TT ON TT.TENANCY_ID = TE.TENANCY_ID
            WHERE TE.UNIT_ID = U.UNIT_ID
              AND TT.TENANT_ID = :tenantId
          )
        `;
        binds.tenantId = Number(req.user!.tenantId);
      }

      const allowed = await connection.execute(accessSql, binds, {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
      });
      if (!allowed.rows || allowed.rows.length === 0) {
        res.status(403).json({ success: false, message: "You do not have permission to submit a request for this unit." });
        return;
      }

      const inserted = await connection.execute(
        `INSERT INTO MAINTENANCE_REQUESTS (UNIT_ID, REQUEST_DATE, DESCRIPTION, PRIORITY)
         VALUES (:unitId, SYSDATE, :description, :priority)
         RETURNING MAINTENANCE_ID INTO :maintenanceId`,
        {
          unitId: { val: unitId, type: oracledb.NUMBER },
          description: { val: description, type: oracledb.STRING, maxSize: 500 },
          priority: { val: priority, type: oracledb.STRING, maxSize: 20 },
          maintenanceId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        },
        { autoCommit: true }
      );

      const outBinds = inserted.outBinds as { maintenanceId?: number[] } | undefined;
      const maintenanceId = outBinds?.maintenanceId?.[0];
      res.status(201).json({
        success: true,
        maintenanceId,
        message: "Maintenance request submitted successfully.",
      });
    } catch (error) {
      console.error("MAINTENANCE_REQUESTS API POST error:", error);
      res.status(400).json({
        success: false,
        message: "Unable to submit the maintenance request. Check the details and Oracle database rules, including permitted days for changes.",
      });
    } finally {
      if (connection) await connection.close();
    }
  }
);

export default router;
