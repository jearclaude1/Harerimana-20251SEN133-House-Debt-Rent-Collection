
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

function positiveInteger(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

// GET: Retrieve rent payment history.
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
                RP.PAYMENT_ID,
                RP.TENANCY_ID,
                RP.AMOUNT,
                RP.PAYMENT_DATE,
                RP.PAYMENT_METHOD,
                TE.UNIT_ID,
                U.UNIT_NUMBER,
                P.ADDRESS AS PROPERTY_ADDRESS,
                (
                  SELECT LISTAGG(T.FULL_NAME, ', ')
                         WITHIN GROUP (ORDER BY T.FULL_NAME)
                  FROM TENANCY_TENANTS TT
                  JOIN TENANTS T
                    ON T.TENANT_ID = TT.TENANT_ID
                  WHERE TT.TENANCY_ID = TE.TENANCY_ID
                ) AS TENANT_NAME
             FROM RENT_PAYMENTS RP
             JOIN TENANCIES TE
               ON TE.TENANCY_ID = RP.TENANCY_ID
             JOIN UNITS U
               ON U.UNIT_ID = TE.UNIT_ID
             JOIN PROPERTIES P
               ON P.PROPERTY_ID = U.PROPERTY_ID
             ORDER BY RP.PAYMENT_DATE DESC, RP.PAYMENT_ID DESC
             FETCH FIRST 200 ROWS ONLY`
          : `SELECT
                RP.PAYMENT_ID,
                RP.TENANCY_ID,
                RP.AMOUNT,
                RP.PAYMENT_DATE,
                RP.PAYMENT_METHOD,
                TE.UNIT_ID,
                U.UNIT_NUMBER,
                P.ADDRESS AS PROPERTY_ADDRESS,
                (
                  SELECT LISTAGG(T.FULL_NAME, ', ')
                         WITHIN GROUP (ORDER BY T.FULL_NAME)
                  FROM TENANCY_TENANTS TT
                  JOIN TENANTS T
                    ON T.TENANT_ID = TT.TENANT_ID
                  WHERE TT.TENANCY_ID = TE.TENANCY_ID
                ) AS TENANT_NAME
             FROM RENT_PAYMENTS RP
             JOIN TENANCIES TE
               ON TE.TENANCY_ID = RP.TENANCY_ID
             JOIN UNITS U
               ON U.UNIT_ID = TE.UNIT_ID
             JOIN PROPERTIES P
               ON P.PROPERTY_ID = U.PROPERTY_ID
             WHERE P.LANDLORD_ID = :landlordId
             ORDER BY RP.PAYMENT_DATE DESC, RP.PAYMENT_ID DESC
             FETCH FIRST 200 ROWS ONLY`,
        isAdmin
          ? []
          : { landlordId: req.user!.landlordId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const payments = result.rows ?? [];

      res.json({
        success: true,
        count: payments.length,
        rows: payments,
        rent_payments: payments,
      });
    } catch (error) {
      console.error("RENT_PAYMENTS GET error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to retrieve rent payment records.",
      });
    } finally {
      if (connection) {
        await connection.close();
      }
    }
  }
);

// POST: Record a full rent payment through the Oracle package.
router.post(
  "/",
  authorizeRoles("ADMIN", "LANDLORD"),
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    const scheduleId = positiveInteger(req.body?.scheduleId);

    const paymentMethod =
      typeof req.body?.paymentMethod === "string"
        ? req.body.paymentMethod.trim()
        : "";

    if (!scheduleId) {
      res.status(400).json({
        success: false,
        message: "Select a valid payment schedule.",
      });
      return;
    }

    if (!paymentMethod || paymentMethod.length > 30) {
      res.status(400).json({
        success: false,
        message: "Enter a valid payment method (maximum 30 characters).",
      });
      return;
    }

    try {
      connection = await getPool().getConnection();

      const isAdmin = req.user!.role === "ADMIN";

      // Verify schedule ownership before recording payment.
      const ownershipResult = await connection.execute(
        isAdmin
          ? `SELECT
                PS.SCHEDULE_ID,
                PS.TENANCY_ID,
                PS.STATUS
             FROM PAYMENT_SCHEDULES PS
             WHERE PS.SCHEDULE_ID = :scheduleId`
          : `SELECT
                PS.SCHEDULE_ID,
                PS.TENANCY_ID,
                PS.STATUS
             FROM PAYMENT_SCHEDULES PS
             JOIN TENANCIES TE
               ON TE.TENANCY_ID = PS.TENANCY_ID
             JOIN UNITS U
               ON U.UNIT_ID = TE.UNIT_ID
             JOIN PROPERTIES P
               ON P.PROPERTY_ID = U.PROPERTY_ID
             WHERE PS.SCHEDULE_ID = :scheduleId
               AND P.LANDLORD_ID = :landlordId`,
        isAdmin
          ? { scheduleId }
          : {
              scheduleId,
              landlordId: req.user!.landlordId,
            },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      if (!ownershipResult.rows || ownershipResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: "Payment schedule was not found in your property portfolio.",
        });
        return;
      }

      // The PL/SQL procedure checks the schedule status,
      // inserts the payment and changes the schedule to PAID.
      const paymentResult = await connection.execute(
        `BEGIN
           PKG_RENT_MANAGEMENT.ADD_RENT_PAYMENT(
             p_schedule_id    => :scheduleId,
             p_payment_method => :paymentMethod,
             p_payment_id     => :paymentId
           );
         END;`,
        {
          scheduleId,
          paymentMethod,
          paymentId: {
            dir: oracledb.BIND_OUT,
            type: oracledb.NUMBER,
          },
        },
        { autoCommit: false }
      );

      const paymentId = (
        paymentResult.outBinds as { paymentId?: number }
      )?.paymentId;

      if (!paymentId) {
        throw new Error("Oracle did not return the new payment ID.");
      }

      await connection.commit();

      res.status(201).json({
        success: true,
        message: "Rent payment recorded successfully.",
        paymentId,
        scheduleId,
      });
    } catch (error) {
      if (connection) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          console.error("Payment rollback error:", rollbackError);
        }
      }

      console.error("RENT_PAYMENTS POST error:", error);

      const oracleError = error as {
        errorNum?: number;
        message?: string;
      };

      if (oracleError.errorNum === 20010) {
        res.status(400).json({
          success: false,
          message: "The database does not allow payment operations on weekdays or public holidays. Please try on a permitted day.",
        });
        return;
      }

      if (oracleError.errorNum === 20002) {
        res.status(400).json({
          success: false,
          message: "This payment schedule is not awaiting payment.",
        });
        return;
      }

      if (oracleError.errorNum === 20003) {
        res.status(404).json({
          success: false,
          message: "Payment schedule was not found.",
        });
        return;
      }

      res.status(400).json({
        success: false,
        message: "Payment could not be recorded. Check the payment information and database rules.",
      });
    } finally {
      if (connection) {
        await connection.close();
      }
    }
  }
);

export default router;