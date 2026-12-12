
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

function sendOracleError(error: unknown, res: Response, fallback: string) {
  const message = error instanceof Error ? error.message : String(error);

  if (message.includes("ORA-20010")) {
    return res.status(403).json({
      success: false,
      message:
        "This operation is not allowed on weekdays or public holidays. Please try on an allowed day.",
    });
  }

  if (message.includes("ORA-20005")) {
    return res.status(400).json({
      success: false,
      message: "The requested extension date must be after the current lease end date.",
    });
  }

  if (message.includes("ORA-20006")) {
    return res.status(400).json({
      success: false,
      message: "A requested extension date is required.",
    });
  }

  if (message.includes("ORA-20007")) {
    return res.status(404).json({
      success: false,
      message: "The rental agreement could not be found.",
    });
  }

  console.error("EXTENSION_REQUESTS API error:", error);

  return res.status(500).json({
    success: false,
    message: fallback,
  });
}

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

// Tenant: list fixed-term tenancies eligible for an extension request.
router.get(
  "/eligible-tenancies",
  authorizeRoles("TENANT"),
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      if (!req.user?.tenantId) {
        return res.status(403).json({
          success: false,
          message: "This account is not linked to a tenant record.",
        });
      }

      connection = await getPool().getConnection();

      const result = await connection.execute(
        `SELECT
           te.TENANCY_ID,
           te.END_DATE AS CURRENT_END_DATE,
           te.START_DATE,
           te.MONTHLY_RENT,
           u.UNIT_NUMBER,
           p.ADDRESS AS PROPERTY_ADDRESS
         FROM TENANCIES te
         INNER JOIN TENANCY_TENANTS tt
           ON tt.TENANCY_ID = te.TENANCY_ID
         INNER JOIN UNITS u
           ON u.UNIT_ID = te.UNIT_ID
         INNER JOIN PROPERTIES p
           ON p.PROPERTY_ID = u.PROPERTY_ID
         WHERE tt.TENANT_ID = :tenantId
           AND te.END_DATE IS NOT NULL
           AND NOT EXISTS (
             SELECT 1
             FROM EXTENSION_REQUESTS er
             WHERE er.TENANCY_ID = te.TENANCY_ID
               AND er.STATUS = 'PENDING'
           )
         ORDER BY te.END_DATE DESC`,
        { tenantId: req.user.tenantId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      return res.json({
        success: true,
        count: result.rows?.length ?? 0,
        rows: result.rows ?? [],
      });
    } catch (error) {
      return sendOracleError(
        error,
        res,
        "Unable to retrieve eligible rental agreements."
      );
    } finally {
      if (connection) await connection.close();
    }
  }
);

// Admin, landlord or tenant: retrieve requests within their own access scope.
router.get(
  "/",
  authorizeRoles("ADMIN", "LANDLORD", "TENANT"),
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      connection = await getPool().getConnection();

      const role = req.user!.role;

      let sql = `
        SELECT
          er.EXTENSION_ID,
          er.TENANCY_ID,
          er.REQUEST_DATE,
          er.REQUESTED_UNTIL,
          er.STATUS,
          te.START_DATE,
          te.END_DATE AS CURRENT_END_DATE,
          te.MONTHLY_RENT,
          u.UNIT_NUMBER,
          p.ADDRESS AS PROPERTY_ADDRESS,
          (
            SELECT LISTAGG(t.FULL_NAME, ', ')
                     WITHIN GROUP (ORDER BY t.FULL_NAME)
            FROM TENANCY_TENANTS tt
            INNER JOIN TENANTS t
              ON t.TENANT_ID = tt.TENANT_ID
            WHERE tt.TENANCY_ID = er.TENANCY_ID
          ) AS TENANT_NAME
        FROM EXTENSION_REQUESTS er
        INNER JOIN TENANCIES te
          ON te.TENANCY_ID = er.TENANCY_ID
        INNER JOIN UNITS u
          ON u.UNIT_ID = te.UNIT_ID
        INNER JOIN PROPERTIES p
          ON p.PROPERTY_ID = u.PROPERTY_ID
      `;

      const binds: Record<string, number> = {};

      if (role === "LANDLORD") {
        if (!req.user!.landlordId) {
          return res.status(403).json({
            success: false,
            message: "This account is not linked to a landlord record.",
          });
        }

        sql += ` WHERE p.LANDLORD_ID = :landlordId`;
        binds.landlordId = req.user!.landlordId;
      } else if (role === "TENANT") {
        if (!req.user!.tenantId) {
          return res.status(403).json({
            success: false,
            message: "This account is not linked to a tenant record.",
          });
        }

        sql += `
          WHERE EXISTS (
            SELECT 1
            FROM TENANCY_TENANTS tt
            WHERE tt.TENANCY_ID = er.TENANCY_ID
              AND tt.TENANT_ID = :tenantId
          )
        `;
        binds.tenantId = req.user!.tenantId;
      }

      sql += ` ORDER BY er.REQUEST_DATE DESC FETCH FIRST 200 ROWS ONLY`;

      const result = await connection.execute(sql, binds, {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
      });

      return res.json({
        success: true,
        count: result.rows?.length ?? 0,
        rows: result.rows ?? [],
      });
    } catch (error) {
      return sendOracleError(
        error,
        res,
        "Unable to retrieve lease extension requests."
      );
    } finally {
      if (connection) await connection.close();
    }
  }
);

// Tenant: submit a lease extension request using the existing PL/SQL package.
router.post(
  "/",
  authorizeRoles("TENANT"),
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      const tenancyId = Number(req.body?.tenancyId);
      const requestedUntil = req.body?.requestedUntil;

      if (!Number.isInteger(tenancyId) || tenancyId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Select a valid rental agreement.",
        });
      }

      if (!validDate(requestedUntil)) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid requested end date.",
        });
      }

      if (!req.user?.tenantId) {
        return res.status(403).json({
          success: false,
          message: "This account is not linked to a tenant record.",
        });
      }

      connection = await getPool().getConnection();

      const ownership = await connection.execute(
        `SELECT te.END_DATE
         FROM TENANCIES te
         INNER JOIN TENANCY_TENANTS tt
           ON tt.TENANCY_ID = te.TENANCY_ID
         WHERE te.TENANCY_ID = :tenancyId
           AND tt.TENANT_ID = :tenantId
         FOR UPDATE OF te.END_DATE`,
        {
          tenancyId,
          tenantId: req.user.tenantId,
        },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const tenancy = (ownership.rows?.[0] ?? null) as
        | { END_DATE: Date | string | null }
        | null;

      if (!tenancy) {
        await connection.rollback();

        return res.status(404).json({
          success: false,
          message: "This rental agreement does not belong to your account.",
        });
      }

      if (!tenancy.END_DATE) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Only fixed-term rental agreements can be extended.",
        });
      }

      const currentEndDate =
        tenancy.END_DATE instanceof Date
          ? tenancy.END_DATE.toISOString().slice(0, 10)
          : String(tenancy.END_DATE).slice(0, 10);

      if (requestedUntil <= currentEndDate) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "The requested date must be after the current lease end date.",
        });
      }

      const result = await connection.execute(
        `BEGIN
           PKG_RENT_MANAGEMENT.ADD_EXTENSION_REQUEST(
             p_tenancy_id => :tenancyId,
             p_requested_until => TO_DATE(:requestedUntil, 'YYYY-MM-DD'),
             p_extension_id => :extensionId
           );
         END;`,
        {
          tenancyId,
          requestedUntil,
          extensionId: {
            dir: oracledb.BIND_OUT,
            type: oracledb.NUMBER,
          },
        },
        { autoCommit: false }
      );

      const outBinds = result.outBinds as {
        extensionId?: number;
      };

      await connection.commit();

      return res.status(201).json({
        success: true,
        message: "Lease extension request submitted successfully.",
        extensionId: outBinds.extensionId,
      });
    } catch (error) {
      if (connection) await connection.rollback();

      return sendOracleError(
        error,
        res,
        "Unable to submit the lease extension request."
      );
    } finally {
      if (connection) await connection.close();
    }
  }
);

// Landlord: approve or reject a pending lease extension request.
router.post(
  "/:id/decision",
  authorizeRoles("LANDLORD"),
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      const extensionId = Number(req.params.id);
      const decision = String(req.body?.decision ?? "").toUpperCase();

      if (!Number.isInteger(extensionId) || extensionId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid extension request identifier.",
        });
      }

      if (!["APPROVED", "REJECTED"].includes(decision)) {
        return res.status(400).json({
          success: false,
          message: "Decision must be APPROVED or REJECTED.",
        });
      }

      if (!req.user?.landlordId) {
        return res.status(403).json({
          success: false,
          message: "This account is not linked to a landlord record.",
        });
      }

      connection = await getPool().getConnection();

      const requestResult = await connection.execute(
        `SELECT
           er.EXTENSION_ID,
           er.TENANCY_ID,
           er.REQUESTED_UNTIL,
           er.STATUS,
           te.END_DATE AS CURRENT_END_DATE,
           te.UNIT_ID
         FROM EXTENSION_REQUESTS er
         INNER JOIN TENANCIES te
           ON te.TENANCY_ID = er.TENANCY_ID
         INNER JOIN UNITS u
           ON u.UNIT_ID = te.UNIT_ID
         INNER JOIN PROPERTIES p
           ON p.PROPERTY_ID = u.PROPERTY_ID
         WHERE er.EXTENSION_ID = :extensionId
           AND p.LANDLORD_ID = :landlordId
         FOR UPDATE OF er.STATUS`,
        {
          extensionId,
          landlordId: req.user.landlordId,
        },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const request = (requestResult.rows?.[0] ?? null) as {
        EXTENSION_ID: number;
        TENANCY_ID: number;
        REQUESTED_UNTIL: Date | string;
        STATUS: string;
        CURRENT_END_DATE: Date | string | null;
        UNIT_ID: number;
      } | null;

      if (!request) {
        await connection.rollback();

        return res.status(404).json({
          success: false,
          message: "The request was not found in your rental properties.",
        });
      }

      if (request.STATUS !== "PENDING") {
        await connection.rollback();

        return res.status(409).json({
          success: false,
          message: "This request has already been reviewed.",
        });
      }

      if (decision === "APPROVED") {
        if (!request.CURRENT_END_DATE) {
          await connection.rollback();

          return res.status(400).json({
            success: false,
            message: "This tenancy does not have a fixed end date.",
          });
        }

        const requestedUntil =
          request.REQUESTED_UNTIL instanceof Date
            ? request.REQUESTED_UNTIL.toISOString().slice(0, 10)
            : String(request.REQUESTED_UNTIL).slice(0, 10);

        const currentEndDate =
          request.CURRENT_END_DATE instanceof Date
            ? request.CURRENT_END_DATE.toISOString().slice(0, 10)
            : String(request.CURRENT_END_DATE).slice(0, 10);

        if (requestedUntil <= currentEndDate) {
          await connection.rollback();

          return res.status(409).json({
            success: false,
            message: "The requested date is no longer after the current lease end date.",
          });
        }

        // Do not extend a lease into another tenant's rental period.
        const conflictResult = await connection.execute(
          `SELECT COUNT(*) AS CONFLICT_COUNT
           FROM TENANCIES other_te
           INNER JOIN TENANCIES current_te
             ON current_te.TENANCY_ID = :tenancyId
           WHERE other_te.UNIT_ID = current_te.UNIT_ID
             AND other_te.TENANCY_ID <> current_te.TENANCY_ID
             AND other_te.START_DATE <= TO_DATE(:requestedUntil, 'YYYY-MM-DD')
             AND NVL(other_te.END_DATE, DATE '9999-12-31')
                 > current_te.END_DATE`,
          {
            tenancyId: request.TENANCY_ID,
            requestedUntil,
          },
          { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const conflictCount = Number(
          (conflictResult.rows?.[0] as { CONFLICT_COUNT?: number })
            ?.CONFLICT_COUNT ?? 0
        );

        if (conflictCount > 0) {
          await connection.rollback();

          return res.status(409).json({
            success: false,
            message:
              "This extension would overlap another rental agreement for the same unit.",
          });
        }

        // Update the registered tenancy only after landlord approval.
        await connection.execute(
          `UPDATE TENANCIES
           SET END_DATE = TO_DATE(:requestedUntil, 'YYYY-MM-DD')
           WHERE TENANCY_ID = :tenancyId`,
          {
            requestedUntil,
            tenancyId: request.TENANCY_ID,
          },
          { autoCommit: false }
        );
      }

      await connection.execute(
        `UPDATE EXTENSION_REQUESTS
         SET STATUS = :decision
         WHERE EXTENSION_ID = :extensionId
           AND STATUS = 'PENDING'`,
        { decision, extensionId },
        { autoCommit: false }
      );

      await connection.commit();

      return res.json({
        success: true,
        message:
          decision === "APPROVED"
            ? "Lease extension approved. The registered tenancy end date has been updated."
            : "Lease extension request rejected.",
        extensionId,
        decision,
      });
    } catch (error) {
      if (connection) await connection.rollback();

      return sendOracleError(
        error,
        res,
        "Unable to process the lease extension decision."
      );
    } finally {
      if (connection) await connection.close();
    }
  }
);

export default router;