
import { Router, Response } from "express";
import oracledb from "oracledb";
import { getPool } from "../config/db.js";
import {
  authenticateToken,
  authorizeRoles,
  AuthenticatedRequest,
} from "../middleware/auth.js";

const router = Router();

// All administrator routes require an authenticated ADMIN.
router.use(authenticateToken, authorizeRoles("ADMIN"));

// 1. VIEW PENDING LANDLORD REGISTRATIONS
router.get("/registrations/pending", async (_req: AuthenticatedRequest, res: Response) => {
  let connection: oracledb.Connection | undefined;

  try {
    connection = await getPool().getConnection();

    const result = await connection.execute(
      `SELECT REGISTRATION_ID, FULL_NAME, EMAIL, PHONE,
              USERNAME, STATUS, SUBMITTED_AT
       FROM LANDLORD_REGISTRATIONS
       WHERE STATUS = 'PENDING'
       ORDER BY SUBMITTED_AT ASC`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json({
      success: true,
      count: result.rows?.length ?? 0,
      registrations: result.rows ?? [],
    });
  } catch (error) {
    console.error("Pending registrations error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to retrieve pending registrations.",
    });
  } finally {
    if (connection) await connection.close();
  }
});

// 2. APPROVE A LANDLORD REGISTRATION
router.post(
  "/registrations/:id/approve",
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      const registrationId = Number(req.params.id);

      if (!Number.isSafeInteger(registrationId) || registrationId <= 0) {
        res.status(400).json({
          success: false,
          message: "Invalid registration ID.",
        });
        return;
      }

      connection = await getPool().getConnection();

      const registrationResult = await connection.execute(
        `SELECT REGISTRATION_ID, FULL_NAME, EMAIL, PHONE,
                USERNAME, PASSWORD_HASH, STATUS
         FROM LANDLORD_REGISTRATIONS
         WHERE REGISTRATION_ID = :registrationId
         FOR UPDATE`,
        { registrationId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const registrations = registrationResult.rows as Array<{
        REGISTRATION_ID: number;
        FULL_NAME: string;
        EMAIL: string | null;
        PHONE: string | null;
        USERNAME: string;
        PASSWORD_HASH: string;
        STATUS: string;
      }>;

      const registration = registrations?.[0];

      if (!registration || registration.STATUS !== "PENDING") {
        await connection.rollback();
        res.status(404).json({
          success: false,
          message: "Pending registration not found.",
        });
        return;
      }

      const landlordResult = await connection.execute(
        `INSERT INTO LANDLORDS (FULL_NAME, EMAIL, PHONE)
         VALUES (:fullName, :email, :phone)
         RETURNING LANDLORD_ID INTO :landlordId`,
        {
          fullName: registration.FULL_NAME,
          email: registration.EMAIL,
          phone: registration.PHONE,
          landlordId: {
            dir: oracledb.BIND_OUT,
            type: oracledb.NUMBER,
          },
        }
      );

      const outBinds = landlordResult.outBinds as {
        landlordId: number[];
      };

      const landlordId = outBinds.landlordId[0];

      await connection.execute(
        `INSERT INTO USERS
         (USERNAME, PASSWORD_HASH, ROLE, LANDLORD_ID,
          TENANT_ID, IS_ACTIVE, CREATED_AT)
         VALUES
         (:username, :passwordHash, 'LANDLORD',
          :landlordId, NULL, 'Y', SYSTIMESTAMP)`,
        {
          username: registration.USERNAME,
          passwordHash: registration.PASSWORD_HASH,
          landlordId,
        }
      );

      await connection.execute(
        `UPDATE LANDLORD_REGISTRATIONS
         SET STATUS = 'APPROVED',
             REVIEWED_AT = SYSTIMESTAMP,
             REVIEWED_BY = :adminId
         WHERE REGISTRATION_ID = :registrationId`,
        {
          adminId: req.user!.userId,
          registrationId,
        }
      );

      await connection.commit();

      res.json({
        success: true,
        message: "Landlord registration approved successfully.",
        landlordId,
        username: registration.USERNAME,
      });
    } catch (error) {
      if (connection) await connection.rollback();

      console.error("Landlord approval error:", error);
      res.status(500).json({
        success: false,
        message: "Approval failed. Check whether today is a restricted day or whether the database rejected the operation.",
      });
    } finally {
      if (connection) await connection.close();
    }
  }
);

// 3. REJECT A LANDLORD REGISTRATION
router.post(
  "/registrations/:id/reject",
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      const registrationId = Number(req.params.id);
      const reason =
        typeof req.body?.reason === "string"
          ? req.body.reason.trim()
          : "";

      if (!Number.isSafeInteger(registrationId) || registrationId <= 0) {
        res.status(400).json({
          success: false,
          message: "Invalid registration ID.",
        });
        return;
      }

      if (!reason) {
        res.status(400).json({
          success: false,
          message: "Please provide a rejection reason.",
        });
        return;
      }

      connection = await getPool().getConnection();

      const result = await connection.execute(
        `UPDATE LANDLORD_REGISTRATIONS
         SET STATUS = 'REJECTED',
             REVIEWED_AT = SYSTIMESTAMP,
             REVIEWED_BY = :adminId,
             REJECTION_REASON = :reason
         WHERE REGISTRATION_ID = :registrationId
           AND STATUS = 'PENDING'`,
        {
          adminId: req.user!.userId,
          reason,
          registrationId,
        }
      );

      if (result.rowsAffected === 0) {
        await connection.rollback();
        res.status(404).json({
          success: false,
          message: "Pending registration not found.",
        });
        return;
      }

      await connection.commit();

      res.json({
        success: true,
        message: "Landlord registration rejected successfully.",
      });
    } catch (error) {
      if (connection) await connection.rollback();

      console.error("Landlord rejection error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to reject this registration.",
      });
    } finally {
      if (connection) await connection.close();
    }
  }
);

export default router;
