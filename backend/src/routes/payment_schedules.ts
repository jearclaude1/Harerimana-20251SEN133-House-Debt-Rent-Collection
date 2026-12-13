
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

// Shared schedule query.
const scheduleDetails = `
  SELECT
      PS.SCHEDULE_ID,
      PS.TENANCY_ID,
      PS.DUE_DATE,
      PS.AMOUNT_DUE,
      PS.STATUS,
      TE.UNIT_ID,
      TE.MONTHLY_RENT,
      TE.DUE_DAY,
      U.UNIT_NUMBER,
      P.ADDRESS AS PROPERTY_ADDRESS,
      (
        SELECT LISTAGG(T.FULL_NAME, ', ')
               WITHIN GROUP (ORDER BY T.FULL_NAME)
        FROM TENANCY_TENANTS TT
        JOIN TENANTS T
          ON T.TENANT_ID = TT.TENANT_ID
        WHERE TT.TENANCY_ID = TE.TENANCY_ID
      ) AS TENANT_NAME,
      CASE
        WHEN UPPER(TRIM(PS.STATUS)) = 'PAID' THEN 0
        WHEN PS.DUE_DATE < TRUNC(SYSDATE) THEN 1
        ELSE 0
      END AS IS_OVERDUE
  FROM PAYMENT_SCHEDULES PS
  JOIN TENANCIES TE
    ON TE.TENANCY_ID = PS.TENANCY_ID
  JOIN UNITS U
    ON U.UNIT_ID = TE.UNIT_ID
  JOIN PROPERTIES P
    ON P.PROPERTY_ID = U.PROPERTY_ID
`;

// GET: Retrieve all payment schedules visible to the user.
router.get(
  "/",
  authorizeRoles("ADMIN", "LANDLORD", "TENANT"),
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      const isTenant = req.user!.role === "TENANT";
      if (isTenant && !req.user!.tenantId) {
        res.status(403).json({
          success: false,
          message: "A tenant account is required to view rent schedules.",
        });
        return;
      }

      connection = await getPool().getConnection();

      const isAdmin = req.user!.role === "ADMIN";

      const result = await connection.execute(
        scheduleDetails +
          (isAdmin
            ? ` ORDER BY PS.DUE_DATE DESC, PS.SCHEDULE_ID DESC
                FETCH FIRST 500 ROWS ONLY`
            : isTenant
              ? ` WHERE EXISTS (
                    SELECT 1
                    FROM TENANCY_TENANTS TT
                    WHERE TT.TENANCY_ID = TE.TENANCY_ID
                      AND TT.TENANT_ID = :tenantId
                  )
                  ORDER BY PS.DUE_DATE DESC, PS.SCHEDULE_ID DESC
                  FETCH FIRST 500 ROWS ONLY`
              : ` WHERE P.LANDLORD_ID = :landlordId
                ORDER BY PS.DUE_DATE DESC, PS.SCHEDULE_ID DESC
                FETCH FIRST 500 ROWS ONLY`),
        isAdmin ? [] : isTenant
          ? { tenantId: req.user!.tenantId }
          : { landlordId: req.user!.landlordId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const schedules = result.rows ?? [];

      res.json({
        success: true,
        count: schedules.length,
        rows: schedules,
        payment_schedules: schedules,
      });
    } catch (error) {
      console.error("PAYMENT_SCHEDULES GET error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to retrieve payment schedules.",
      });
    } finally {
      if (connection) {
        await connection.close();
      }
    }
  }
);

// GET: Retrieve schedules that can receive a full payment.
router.get(
  "/unpaid",
  authorizeRoles("ADMIN", "LANDLORD"),
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      connection = await getPool().getConnection();

      const isAdmin = req.user!.role === "ADMIN";

      const result = await connection.execute(
        scheduleDetails +
          (isAdmin
            ? ` WHERE UPPER(TRIM(PS.STATUS)) IN ('PENDING', 'OVERDUE')
                ORDER BY PS.DUE_DATE ASC, PS.SCHEDULE_ID ASC`
            : ` WHERE P.LANDLORD_ID = :landlordId
                  AND UPPER(TRIM(PS.STATUS)) IN ('PENDING', 'OVERDUE')
                ORDER BY PS.DUE_DATE ASC, PS.SCHEDULE_ID ASC`),
        isAdmin
          ? []
          : { landlordId: req.user!.landlordId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const schedules = result.rows ?? [];

      res.json({
        success: true,
        count: schedules.length,
        rows: schedules,
      });
    } catch (error) {
      console.error("UNPAID SCHEDULES GET error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to retrieve unpaid payment schedules.",
      });
    } finally {
      if (connection) {
        await connection.close();
      }
    }
  }
);

export default router;