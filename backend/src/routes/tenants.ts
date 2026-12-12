
import { Router } from "express";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { sendTenantActivationEmail } from "../services/mailer.js";
import type { Request, Response } from "express";
import oracledb from "oracledb";
import { getPool } from "../config/db.js";
import { authenticateToken, authorizeRoles } from "../middleware/auth.js";

const router = Router();

type AuthenticatedUser = {
  userId: number;
  username: string;
  role: "ADMIN" | "LANDLORD" | "TENANT";
  landlordId: number | null;
  tenantId: number | null;
};

type AuthenticatedRequest = Request & {
  user?: AuthenticatedUser;
};

function positiveInteger(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

// Generate monthly dates using the original lease-start day.
// Short months use their final calendar day.
function generateDueDates(
  startDate: string,
  endDate: string | null,
  dueDay: number
): string[] {
  const start = new Date(`${startDate}T00:00:00.000Z`);
  const dates: string[] = [];

  // Fixed leases run through their end date.
  // Indefinite leases receive 12 schedules, including the first one.
  const maximumSchedules = endDate ? 1200 : 12;

  for (let i = 0; i < maximumSchedules; i++) {
    const year = start.getUTCFullYear();
    const month = start.getUTCMonth() + i;

    const targetFirstDay = new Date(Date.UTC(year, month, 1));
    const targetYear = targetFirstDay.getUTCFullYear();
    const targetMonth = targetFirstDay.getUTCMonth();

    const lastDay = new Date(
      Date.UTC(targetYear, targetMonth + 1, 0)
    ).getUTCDate();

    const actualDay = Math.min(dueDay, lastDay);

    const dueDate = new Date(
      Date.UTC(targetYear, targetMonth, actualDay)
    );

    const dateString = dueDate.toISOString().slice(0, 10);

    if (endDate && dateString > endDate) {
      break;
    }

    dates.push(dateString);
  }

  return dates;
}

// GET: Retrieve tenants visible to the logged-in user.
router.get(
  "/",
  authenticateToken,
  authorizeRoles("ADMIN", "LANDLORD"),
  async (req: Request, res: Response): Promise<void> => {
    const authReq = req as AuthenticatedRequest;

    try {
      const connection = await getPool().getConnection();

      try {
        let result;

        if (authReq.user?.role === "ADMIN") {
          result = await connection.execute(
            `SELECT T.TENANT_ID, T.FULL_NAME, T.CONTACT, T.EMAIL,
                    U.IS_ACTIVE AS ACCOUNT_ACTIVE
             FROM TENANTS T
             LEFT JOIN USERS U
               ON U.TENANT_ID = T.TENANT_ID
              AND U.ROLE = 'TENANT'
             ORDER BY T.TENANT_ID DESC
             FETCH FIRST 500 ROWS ONLY`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
          );
        } else {
          result = await connection.execute(
            `SELECT DISTINCT
                T.TENANT_ID,
                T.FULL_NAME,
                T.CONTACT,
                T.EMAIL,
                U.IS_ACTIVE AS ACCOUNT_ACTIVE
             FROM TENANTS T
             JOIN LANDLORD_TENANTS LT
               ON LT.TENANT_ID = T.TENANT_ID
             LEFT JOIN USERS U
               ON U.TENANT_ID = T.TENANT_ID
              AND U.ROLE = 'TENANT'
             WHERE LT.LANDLORD_ID = :landlordId
             ORDER BY T.TENANT_ID DESC
             FETCH FIRST 500 ROWS ONLY`,
            { landlordId: authReq.user?.landlordId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
          );
        }

        const rows = result.rows ?? [];

        res.json({
          success: true,
          count: rows.length,
          rows,
        });
      } finally {
        await connection.close();
      }
    } catch (error) {
      console.error("GET tenants error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to retrieve tenants.",
      });
    }
  }
);

// GET: Retrieve rental units belonging to the logged-in landlord.
router.get(
  "/assignment-options",
  authenticateToken,
  authorizeRoles("LANDLORD"),
  async (req: Request, res: Response): Promise<void> => {
    const authReq = req as AuthenticatedRequest;
    const landlordId = authReq.user?.landlordId;

    if (!landlordId) {
      res.status(403).json({
        success: false,
        message: "A valid landlord account is required.",
      });
      return;
    }

    try {
      const connection = await getPool().getConnection();

      try {
        const result = await connection.execute(
          `SELECT
              P.PROPERTY_ID,
              P.ADDRESS,
              P.TYPE,
              U.UNIT_ID,
              U.UNIT_NUMBER,
              U.BEDROOMS,
              U.BATHROOMS,
              U.RENT_PRICE
           FROM PROPERTIES P
           JOIN UNITS U
             ON U.PROPERTY_ID = P.PROPERTY_ID
           WHERE P.LANDLORD_ID = :landlordId
           ORDER BY P.PROPERTY_ID, U.UNIT_ID`,
          { landlordId },
          { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const rows = result.rows ?? [];

        res.json({
          success: true,
          count: rows.length,
          rows,
        });
      } finally {
        await connection.close();
      }
    } catch (error) {
      console.error("Assignment options error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to load rental units.",
      });
    }
  }
);

// POST: Register tenant, create tenancy and generate payment schedules.
router.post(
  "/",
  authenticateToken,
  authorizeRoles("LANDLORD"),
  async (req: Request, res: Response): Promise<void> => {
    const authReq = req as AuthenticatedRequest;
    const landlordId = authReq.user?.landlordId;

    if (!landlordId) {
      res.status(403).json({
        success: false,
        message: "A valid landlord account is required.",
      });
      return;
    }

    const {
      fullName,
      contact,
      email,
      propertyId,
      unitId,
      monthlyRent,
      dueDay,
      startDate,
      endDate,
    } = req.body ?? {};

    const cleanName =
      typeof fullName === "string" ? fullName.trim() : "";

    const cleanContact =
      typeof contact === "string" ? contact.trim() : "";

    const cleanEmail =
      typeof email === "string" ? email.trim() : "";

    const parsedPropertyId = positiveInteger(propertyId);
    const parsedUnitId = positiveInteger(unitId);
    const parsedRent = Number(monthlyRent);
    const parsedDueDay = Number(dueDay);

    if (!cleanName || !cleanContact || !cleanEmail) {
      res.status(400).json({
        success: false,
        message: "Tenant full name, contact and email are required.",
      });
      return;
    }

    if (cleanName.length > 200 || cleanContact.length > 100) {
      res.status(400).json({
        success: false,
        message: "Tenant name or contact is too long.",
      });
      return;
    }

    if (
      cleanEmail &&
      (
        cleanEmail.length > 200 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Enter a valid email address.",
      });
      return;
    }

    if (!parsedPropertyId || !parsedUnitId) {
      res.status(400).json({
        success: false,
        message: "Select a valid property and rental unit.",
      });
      return;
    }

    if (!Number.isFinite(parsedRent) || parsedRent <= 0) {
      res.status(400).json({
        success: false,
        message: "Monthly rent must be greater than zero.",
      });
      return;
    }

    if (
      !Number.isInteger(parsedDueDay) ||
      parsedDueDay < 1 ||
      parsedDueDay > 31
    ) {
      res.status(400).json({
        success: false,
        message: "Payment due day must be between 1 and 31.",
      });
      return;
    }

    if (!validDate(startDate)) {
      res.status(400).json({
        success: false,
        message: "Enter a valid lease start date.",
      });
      return;
    }

    // The monthly due day must match the lease start day.
    const startDay = Number(startDate.slice(8, 10));

    if (parsedDueDay !== startDay) {
      res.status(400).json({
        success: false,
        message: "Payment due day must match the lease start date's day.",
      });
      return;
    }

    if (
      endDate !== null &&
      endDate !== undefined &&
      endDate !== ""
    ) {
      if (!validDate(endDate) || endDate <= startDate) {
        res.status(400).json({
          success: false,
          message: "Lease end date must be later than the start date.",
        });
        return;
      }
    }

    const cleanEndDate =
      typeof endDate === "string" && endDate.trim() !== ""
        ? endDate
        : null;

    const dueDates = generateDueDates(
      startDate,
      cleanEndDate,
      parsedDueDay
    );

    if (dueDates.length === 0) {
      res.status(400).json({
        success: false,
        message: "No valid payment dates could be generated.",
      });
      return;
    }

    let connection: oracledb.Connection | null = null;
    let activationEmail: { email: string; name: string; url: string } | null = null;

    try {
      connection = await getPool().getConnection();
      const db = connection;

      // Verify that the selected unit belongs to this landlord.
      const unitResult = await db.execute(
        `SELECT
            U.UNIT_ID,
            U.PROPERTY_ID
         FROM UNITS U
         JOIN PROPERTIES P
           ON P.PROPERTY_ID = U.PROPERTY_ID
         WHERE U.UNIT_ID = :unitId
           AND U.PROPERTY_ID = :propertyId
           AND P.LANDLORD_ID = :landlordId
         FOR UPDATE OF U.UNIT_ID`,
        {
          unitId: parsedUnitId,
          propertyId: parsedPropertyId,
          landlordId,
        },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      if (!unitResult.rows || unitResult.rows.length === 0) {
        await db.rollback();

        res.status(403).json({
          success: false,
          message: "The selected unit does not belong to your property portfolio.",
        });
        return;
      }

      // Check for overlapping tenancies.
      const overlapResult = await db.execute(
        `SELECT COUNT(*) AS ACTIVE_COUNT
         FROM TENANCIES
         WHERE UNIT_ID = :unitId
           AND (
             END_DATE IS NULL OR
             END_DATE >= TO_DATE(:startDate, 'YYYY-MM-DD')
           )
           AND (
             :endDate IS NULL OR
             START_DATE <= TO_DATE(:endDate, 'YYYY-MM-DD')
           )`,
        {
          unitId: parsedUnitId,
          startDate,
          endDate: cleanEndDate,
        },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const overlapRows = overlapResult.rows as
        | Array<{ ACTIVE_COUNT: number }>
        | undefined;

      if (Number(overlapRows?.[0]?.ACTIVE_COUNT ?? 0) > 0) {
        await db.rollback();

        res.status(409).json({
          success: false,
          message: "This rental unit already has a tenancy during the selected lease period.",
        });
        return;
      }

      // Prevent duplicate tenant registration under this landlord.
      const duplicateResult = await db.execute(
        `SELECT COUNT(*) AS DUPLICATE_COUNT
         FROM TENANTS T
         JOIN LANDLORD_TENANTS LT
           ON LT.TENANT_ID = T.TENANT_ID
         WHERE LT.LANDLORD_ID = :landlordId
           AND (
             LOWER(TRIM(T.FULL_NAME)) = LOWER(TRIM(:fullName))
             OR TRIM(T.CONTACT) = TRIM(:contact)
             OR (
               :email IS NOT NULL
               AND LOWER(TRIM(T.EMAIL)) = LOWER(TRIM(:email))
             )
           )`,
        {
          landlordId,
          fullName: cleanName,
          contact: cleanContact,
          email: cleanEmail || null,
        },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const duplicateRows = duplicateResult.rows as
        | Array<{ DUPLICATE_COUNT: number }>
        | undefined;

      if (Number(duplicateRows?.[0]?.DUPLICATE_COUNT ?? 0) > 0) {
        await db.rollback();

        res.status(409).json({
          success: false,
          message: "A tenant with matching details is already registered under your account.",
        });
        return;
      }

      // 1. Insert tenant.
      const tenantInsert = await db.execute(
        `INSERT INTO TENANTS
           (FULL_NAME, CONTACT, EMAIL)
         VALUES
           (:fullName, :contact, :email)
         RETURNING TENANT_ID INTO :tenantId`,
        {
          fullName: cleanName,
          contact: cleanContact,
          email: cleanEmail || null,
          tenantId: {
            dir: oracledb.BIND_OUT,
            type: oracledb.NUMBER,
          },
        }
      );

      const tenantId = (
        tenantInsert.outBinds as { tenantId?: number[] }
      )?.tenantId?.[0];

      if (!tenantId) {
        throw new Error("Could not retrieve the new tenant ID.");
      }

      // 2. Link tenant to landlord.
      await db.execute(
        `INSERT INTO LANDLORD_TENANTS
           (LANDLORD_ID, TENANT_ID)
         VALUES
           (:landlordId, :tenantId)`,
        { landlordId, tenantId }
      );

      // 3. Create tenancy.
      const tenancyInsert = await db.execute(
        `INSERT INTO TENANCIES
           (UNIT_ID, START_DATE, END_DATE, MONTHLY_RENT, DUE_DAY)
         VALUES
           (
             :unitId,
             TO_DATE(:startDate, 'YYYY-MM-DD'),
             CASE
               WHEN :endDate IS NULL THEN NULL
               ELSE TO_DATE(:endDate, 'YYYY-MM-DD')
             END,
             :monthlyRent,
             :dueDay
           )
         RETURNING TENANCY_ID INTO :tenancyId`,
        {
          unitId: parsedUnitId,
          startDate,
          endDate: cleanEndDate,
          monthlyRent: parsedRent,
          dueDay: parsedDueDay,
          tenancyId: {
            dir: oracledb.BIND_OUT,
            type: oracledb.NUMBER,
          },
        }
      );

      const tenancyId = (
        tenancyInsert.outBinds as { tenancyId?: number[] }
      )?.tenancyId?.[0];

      if (!tenancyId) {
        throw new Error("Could not retrieve the new tenancy ID.");
      }

      // 4. Link tenant to tenancy as the primary tenant.
      await db.execute(
        `INSERT INTO TENANCY_TENANTS
           (TENANCY_ID, TENANT_ID, IS_PRIMARY)
         VALUES
           (:tenancyId, :tenantId, 'Y')`,
        { tenancyId, tenantId }
      );

      // 5. Create an inactive tenant login and a one-time activation token.
      const username = `tenant${tenantId}`;
      const temporaryPasswordHash = await bcrypt.hash(
        crypto.randomBytes(48).toString("hex"),
        12
      );

      const userInsert = await db.execute(
        `INSERT INTO USERS
           (USERNAME, PASSWORD_HASH, ROLE, LANDLORD_ID, TENANT_ID, IS_ACTIVE)
         VALUES
           (:username, :passwordHash, 'TENANT', NULL, :tenantId, 'N')
         RETURNING USER_ID INTO :userId`,
        {
          username,
          passwordHash: temporaryPasswordHash,
          tenantId,
          userId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        }
      );

      const userId = (userInsert.outBinds as { userId?: number[] })?.userId?.[0];
      if (!userId) throw new Error("Could not create the tenant login account.");

      const rawActivationToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256").update(rawActivationToken).digest("hex");

      await db.execute(
        `INSERT INTO TENANT_ACCOUNT_ACTIVATIONS
           (USER_ID, TOKEN_HASH, EXPIRES_AT)
         VALUES
           (:userId, :tokenHash, SYSTIMESTAMP + INTERVAL '24' HOUR)`,
        { userId, tokenHash }
      );

      // 6. Generate monthly payment schedules.
      for (const dueDate of dueDates) {
        await db.execute(
          `INSERT INTO PAYMENT_SCHEDULES
             (TENANCY_ID, DUE_DATE, AMOUNT_DUE, STATUS)
           VALUES
             (
               :tenancyId,
               TO_DATE(:dueDate, 'YYYY-MM-DD'),
               :amountDue,
               'PENDING'
             )`,
          {
            tenancyId,
            dueDate,
            amountDue: parsedRent,
          }
        );
      }

      // Commit database records before sending the external email.
      await db.commit();

      const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");
      activationEmail = {
        email: cleanEmail,
        name: cleanName,
        url: `${frontendUrl}/?token=${rawActivationToken}`,
      };

      let activationEmailSent = false;
      try {
        if (activationEmail) {
          await sendTenantActivationEmail(activationEmail.email, activationEmail.name, activationEmail.url);
          activationEmailSent = true;
        }
      } catch (emailError) {
        console.error("Tenant activation email could not be sent:", emailError);
      }

      res.status(201).json({
        success: true,
        activationEmailSent,
        message: activationEmailSent
          ? "Tenant registered, assigned to the rental unit, payment schedules generated, and activation email sent."
          : "Tenant and rental records were saved, but the activation email could not be sent. Check SMTP settings and resend the activation email.",
        tenantId,
        tenancyId,
        schedulesCreated: dueDates.length,
        firstDueDate: dueDates[0],
        lastDueDate: dueDates[dueDates.length - 1],
      });
    } catch (error) {
      if (connection) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          console.error("Tenant transaction rollback error:", rollbackError);
        }
      }

      console.error("POST tenants error:", error);

      const oracleError = error as {
        errorNum?: number;
        message?: string;
      };

      if (oracleError.errorNum === 20010) {
        res.status(400).json({
          success: false,
          message: "The database does not allow this operation on weekdays or public holidays. Please try on a permitted day.",
        });
        return;
      }

      res.status(500).json({
        success: false,
        message: "Tenant registration could not be completed. No partial registration was saved. Check the selected unit and database rules.",
      });
    } finally {
      if (connection) {
        try {
          await connection.close();
        } catch (closeError) {
          console.error("Tenant connection close error:", closeError);
        }
      }
    }
  }
);


// POST: Resend a fresh activation link to an existing inactive tenant.
router.post(
  "/:tenantId/resend-activation",
  authenticateToken,
  authorizeRoles("LANDLORD"),
  async (req: Request, res: Response): Promise<void> => {
    const authReq = req as AuthenticatedRequest;
    const landlordId = authReq.user?.landlordId;
    const tenantId = positiveInteger(req.params.tenantId);

    if (!landlordId || !tenantId) {
      res.status(400).json({
        success: false,
        message: "A valid landlord account and tenant ID are required.",
      });
      return;
    }

    let connection: oracledb.Connection | null = null;

    try {
      connection = await getPool().getConnection();

      const tenantResult = await connection.execute(
        `SELECT T.TENANT_ID, T.FULL_NAME, T.EMAIL
         FROM TENANTS T
         JOIN LANDLORD_TENANTS LT ON LT.TENANT_ID = T.TENANT_ID
         WHERE T.TENANT_ID = :tenantId
           AND LT.LANDLORD_ID = :landlordId`,
        { tenantId, landlordId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const tenantRows = tenantResult.rows as Array<{
        TENANT_ID: number;
        FULL_NAME: string;
        EMAIL: string | null;
      }> | undefined;
      const tenant = tenantRows?.[0];

      if (!tenant) {
        res.status(404).json({
          success: false,
          message: "Tenant not found in your rental portfolio.",
        });
        return;
      }

      if (!tenant.EMAIL || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tenant.EMAIL)) {
        res.status(400).json({
          success: false,
          message: "This tenant does not have a valid email address. Update the tenant email first.",
        });
        return;
      }

      // Lock the tenant login row before creating another activation token.
      const userResult = await connection.execute(
        `SELECT USER_ID, IS_ACTIVE
         FROM USERS
         WHERE TENANT_ID = :tenantId
           AND ROLE = 'TENANT'
         FOR UPDATE`,
        { tenantId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const userRows = userResult.rows as Array<{
        USER_ID: number;
        IS_ACTIVE: string;
      }> | undefined;
      const tenantUser = userRows?.[0];

      if (!tenantUser) {
        await connection.rollback();
        res.status(404).json({
          success: false,
          message: "This tenant does not have a login account. Register a tenant account first.",
        });
        return;
      }

      if (tenantUser.IS_ACTIVE === "Y") {
        await connection.rollback();
        res.status(409).json({
          success: false,
          message: "This tenant account is already active. The tenant can sign in.",
        });
        return;
      }

      // Invalidate any previous unused activation links.
      await connection.execute(
        `UPDATE TENANT_ACCOUNT_ACTIVATIONS
         SET USED_AT = SYSTIMESTAMP
         WHERE USER_ID = :userId
           AND USED_AT IS NULL`,
        { userId: tenantUser.USER_ID }
      );

      const rawToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

      await connection.execute(
        `INSERT INTO TENANT_ACCOUNT_ACTIVATIONS
           (USER_ID, TOKEN_HASH, EXPIRES_AT)
         VALUES
           (:userId, :tokenHash, SYSTIMESTAMP + INTERVAL '24' HOUR)`,
        { userId: tenantUser.USER_ID, tokenHash }
      );

      await connection.commit();

      const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");
      const activationUrl = `${frontendUrl}/?token=${rawToken}`;

      try {
        await sendTenantActivationEmail(tenant.EMAIL, tenant.FULL_NAME, activationUrl);
        res.json({
          success: true,
          activationEmailSent: true,
          message: `A new activation email was sent to ${tenant.EMAIL}. The link expires in 24 hours.`,
        });
      } catch (emailError) {
        console.error("Resent tenant activation email could not be sent:", emailError);
        res.status(502).json({
          success: false,
          activationEmailSent: false,
          message: "A new activation link was created, but the email could not be sent. Check the backend email service and try again.",
        });
      }
    } catch (error) {
      if (connection) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          console.error("Resend activation rollback error:", rollbackError);
        }
      }
      console.error("Resend tenant activation error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to resend the tenant activation email.",
      });
    } finally {
      if (connection) {
        try {
          await connection.close();
        } catch (closeError) {
          console.error("Resend activation connection close error:", closeError);
        }
      }
    }
  }
);


export default router;