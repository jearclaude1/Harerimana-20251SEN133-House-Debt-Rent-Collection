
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

// GET overdue notices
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
          ? `SELECT
               n.NOTICE_ID,
               n.SCHEDULE_ID,
               n.NOTICE_DATE,
               n.NOTICE_TYPE,
               n.STATUS,
               ps.TENANCY_ID,
               ps.DUE_DATE,
               ps.AMOUNT_DUE,
               ps.STATUS AS SCHEDULE_STATUS,
               u.UNIT_NUMBER,
               p.ADDRESS AS PROPERTY_ADDRESS,
               (
                 SELECT LISTAGG(t.FULL_NAME, ', ')
                        WITHIN GROUP (ORDER BY t.FULL_NAME)
                 FROM TENANCY_TENANTS tt
                 INNER JOIN TENANTS t
                   ON t.TENANT_ID = tt.TENANT_ID
                 WHERE tt.TENANCY_ID = ps.TENANCY_ID
               ) AS TENANT_NAME
             FROM OVERDUE_NOTICES n
             INNER JOIN PAYMENT_SCHEDULES ps
               ON ps.SCHEDULE_ID = n.SCHEDULE_ID
             INNER JOIN TENANCIES te
               ON te.TENANCY_ID = ps.TENANCY_ID
             INNER JOIN UNITS u
               ON u.UNIT_ID = te.UNIT_ID
             INNER JOIN PROPERTIES p
               ON p.PROPERTY_ID = u.PROPERTY_ID
             ORDER BY n.NOTICE_DATE DESC
             FETCH FIRST 200 ROWS ONLY`
          : `SELECT
               n.NOTICE_ID,
               n.SCHEDULE_ID,
               n.NOTICE_DATE,
               n.NOTICE_TYPE,
               n.STATUS,
               ps.TENANCY_ID,
               ps.DUE_DATE,
               ps.AMOUNT_DUE,
               ps.STATUS AS SCHEDULE_STATUS,
               u.UNIT_NUMBER,
               p.ADDRESS AS PROPERTY_ADDRESS,
               (
                 SELECT LISTAGG(t.FULL_NAME, ', ')
                        WITHIN GROUP (ORDER BY t.FULL_NAME)
                 FROM TENANCY_TENANTS tt
                 INNER JOIN TENANTS t
                   ON t.TENANT_ID = tt.TENANT_ID
                 WHERE tt.TENANCY_ID = ps.TENANCY_ID
               ) AS TENANT_NAME
             FROM OVERDUE_NOTICES n
             INNER JOIN PAYMENT_SCHEDULES ps
               ON ps.SCHEDULE_ID = n.SCHEDULE_ID
             INNER JOIN TENANCIES te
               ON te.TENANCY_ID = ps.TENANCY_ID
             INNER JOIN UNITS u
               ON u.UNIT_ID = te.UNIT_ID
             INNER JOIN PROPERTIES p
               ON p.PROPERTY_ID = u.PROPERTY_ID
             WHERE p.LANDLORD_ID = :landlordId
             ORDER BY n.NOTICE_DATE DESC
             FETCH FIRST 200 ROWS ONLY`,
        isAdmin
          ? []
          : { landlordId: req.user!.landlordId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const notices = result.rows ?? [];

      res.json({
        success: true,
        count: notices.length,
        rows: notices,
        overdue_notices: notices,
      });
    } catch (error) {
      console.error("OVERDUE_NOTICES GET API error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to retrieve overdue notices.",
      });
    } finally {
      if (connection) {
        await connection.close();
      }
    }
  }
);

// POST generate an overdue notice
router.post(
  "/",
  authorizeRoles("ADMIN", "LANDLORD"),
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      const scheduleId = Number(req.body.scheduleId);
      const noticeType = String(req.body.noticeType ?? "").trim();

      if (!Number.isInteger(scheduleId) || scheduleId <= 0) {
        return res.status(400).json({
          success: false,
          message: "A valid payment schedule ID is required.",
        });
      }

      if (!noticeType || noticeType.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Notice type is required and must not exceed 100 characters.",
        });
      }

      connection = await getPool().getConnection();

      const isAdmin = req.user!.role === "ADMIN";

      // Confirm that the schedule exists and belongs to this landlord.
      const ownershipResult = await connection.execute(
        isAdmin
          ? `SELECT SCHEDULE_ID
             FROM PAYMENT_SCHEDULES
             WHERE SCHEDULE_ID = :scheduleId`
          : `SELECT ps.SCHEDULE_ID
             FROM PAYMENT_SCHEDULES ps
             INNER JOIN TENANCIES te
               ON te.TENANCY_ID = ps.TENANCY_ID
             INNER JOIN UNITS u
               ON u.UNIT_ID = te.UNIT_ID
             INNER JOIN PROPERTIES p
               ON p.PROPERTY_ID = u.PROPERTY_ID
             WHERE ps.SCHEDULE_ID = :scheduleId
               AND p.LANDLORD_ID = :landlordId`,
        isAdmin
          ? { scheduleId }
          : {
              scheduleId,
              landlordId: req.user!.landlordId,
            },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      if (!ownershipResult.rows || ownershipResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Payment schedule was not found or you do not have permission to access it.",
        });
      }

      // Prevent generating another notice for the same schedule.
      const existingNotice = await connection.execute(
        `SELECT COUNT(*) AS TOTAL
         FROM OVERDUE_NOTICES
         WHERE SCHEDULE_ID = :scheduleId`,
        { scheduleId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const existingRows = existingNotice.rows as
        | Array<{ TOTAL: number }>
        | undefined;

      if (Number(existingRows?.[0]?.TOTAL ?? 0) > 0) {
        return res.status(409).json({
          success: false,
          message: "An overdue notice already exists for this payment schedule.",
        });
      }

      // Use the existing PL/SQL business procedure.
      const result = await connection.execute(
        `BEGIN
           PKG_RENT_MANAGEMENT.CREATE_OVERDUE_NOTICE(
             p_schedule_id => :scheduleId,
             p_notice_type => :noticeType,
             p_notice_id => :noticeId
           );
         END;`,
        {
          scheduleId,
          noticeType,
          noticeId: {
            dir: oracledb.BIND_OUT,
            type: oracledb.NUMBER,
          },
        },
        { autoCommit: false }
      );

      const outBinds = result.outBinds as
        | { noticeId?: number[] | number }
        | undefined;

      const noticeIdValue = outBinds?.noticeId;
      const noticeId = Array.isArray(noticeIdValue)
        ? noticeIdValue[0]
        : noticeIdValue;

      await connection.commit();

      return res.status(201).json({
        success: true,
        message: "Overdue notice generated successfully.",
        noticeId,
        scheduleId,
      });
    } catch (error: unknown) {
      if (connection) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          console.error("Overdue notice rollback error:", rollbackError);
        }
      }

      const oracleError = error as {
        errorNum?: number;
        message?: string;
      };

      console.error("OVERDUE_NOTICES POST API error:", error);

      if (oracleError.errorNum === 20010) {
        return res.status(400).json({
          success: false,
          message:
            "Database rules do not allow this operation on weekdays or public holidays.",
        });
      }

      if (oracleError.errorNum === 20011) {
        return res.status(400).json({
          success: false,
          message: "This payment schedule is not overdue.",
        });
      }

      if (oracleError.errorNum === 20012) {
        return res.status(400).json({
          success: false,
          message: "Notice type is required.",
        });
      }

      if (oracleError.errorNum === 20013) {
        return res.status(404).json({
          success: false,
          message: "Payment schedule was not found.",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to generate overdue notice.",
      });
    } finally {
      if (connection) {
        await connection.close();
      }
    }
  }
);

export default router;