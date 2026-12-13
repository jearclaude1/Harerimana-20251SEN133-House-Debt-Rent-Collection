
import { Router, Request, Response } from "express";
import oracledb from "oracledb";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { getPool } from "../config/db.js";

const router = Router();

// LANDLORD SELF-REGISTRATION
router.post("/register", async (req: Request, res: Response) => {
  let connection: oracledb.Connection | undefined;

  try {
    const { fullName, email, phone, username, password } = req.body;

    if (
      typeof fullName !== "string" ||
      typeof username !== "string" ||
      typeof password !== "string" ||
      !fullName.trim() ||
      !username.trim() ||
      password.length < 4
    ) {
      res.status(400).json({
        success: false,
        message: "Full name, username and a password of at least 4 characters are required.",
      });
      return;
    }

    const cleanName = fullName.trim();
    const cleanUsername = username.trim();

    connection = await getPool().getConnection();

    const existing = await connection.execute(
      `SELECT USERNAME FROM USERS WHERE USERNAME = :username
       UNION ALL
       SELECT USERNAME FROM LANDLORD_REGISTRATIONS WHERE USERNAME = :username`,
      { username: cleanUsername },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    if (existing.rows && existing.rows.length > 0) {
      res.status(409).json({
        success: false,
        message: "This username is already registered.",
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await connection.execute(
      `INSERT INTO LANDLORD_REGISTRATIONS
       (FULL_NAME, EMAIL, PHONE, USERNAME, PASSWORD_HASH, STATUS)
       VALUES (:fullName, :email, :phone, :username, :passwordHash, 'PENDING')`,
      {
        fullName: cleanName,
        email: typeof email === "string" && email.trim() ? email.trim() : null,
        phone: typeof phone === "string" && phone.trim() ? phone.trim() : null,
        username: cleanUsername,
        passwordHash,
      },
      { autoCommit: true }
    );

    res.status(201).json({
      success: true,
      message: "Registration submitted successfully. Wait for administrator approval.",
    });
  } catch (error) {
    console.error("Landlord registration error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to submit registration. Please try again.",
    });
  } finally {
    if (connection) await connection.close();
  }
});


// TENANT ACCOUNT ACTIVATION
router.post("/activate", async (req: Request, res: Response) => {
  let connection: oracledb.Connection | undefined;

  try {
    const { token, password } = req.body ?? {};
    if (typeof token !== "string" || token.length < 40 ||
        typeof password !== "string" || password.length < 8) {
      res.status(400).json({
        success: false,
        message: "A valid activation link and password of at least 8 characters are required.",
      });
      return;
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const passwordHash = await bcrypt.hash(password, 12);
    connection = await getPool().getConnection();

    const activationResult = await connection.execute(
      `SELECT A.ACTIVATION_ID, A.USER_ID
       FROM TENANT_ACCOUNT_ACTIVATIONS A
       JOIN USERS U ON U.USER_ID = A.USER_ID
       WHERE A.TOKEN_HASH = :tokenHash
         AND A.USED_AT IS NULL
         AND A.EXPIRES_AT > SYSTIMESTAMP
         AND U.ROLE = 'TENANT'
         AND U.IS_ACTIVE = 'N'
       FOR UPDATE OF A.USED_AT`,
      { tokenHash },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    const activations = activationResult.rows as Array<{ ACTIVATION_ID: number; USER_ID: number }> | undefined;
    const activation = activations?.[0];

    if (!activation) {
      await connection.rollback();
      res.status(400).json({
        success: false,
        message: "This activation link is invalid, expired, or has already been used. Ask your landlord to resend it.",
      });
      return;
    }

    await connection.execute(
      `UPDATE USERS
       SET PASSWORD_HASH = :passwordHash, IS_ACTIVE = 'Y'
       WHERE USER_ID = :userId AND ROLE = 'TENANT'`,
      { passwordHash, userId: activation.USER_ID }
    );

    await connection.execute(
      `UPDATE TENANT_ACCOUNT_ACTIVATIONS
       SET USED_AT = SYSTIMESTAMP
       WHERE ACTIVATION_ID = :activationId`,
      { activationId: activation.ACTIVATION_ID }
    );

    await connection.commit();
    res.json({ success: true, message: "Your account is activated. You can now sign in." });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error("Tenant activation error:", error);
    res.status(500).json({ success: false, message: "Unable to activate the account. Please try again." });
  } finally {
    if (connection) await connection.close();
  }
});

// USER LOGIN
router.post("/login", async (req: Request, res: Response) => {
  let connection: oracledb.Connection | undefined;

  try {
    const { username, password } = req.body;

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password
    ) {
      res.status(400).json({
        success: false,
        message: "Email or username and password are required.",
      });
      return;
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      res.status(500).json({
        success: false,
        message: "Authentication configuration is missing.",
      });
      return;
    }

    connection = await getPool().getConnection();

    const loginIdentifier = username.trim();

    const result = await connection.execute(
      `SELECT U.USER_ID, U.USERNAME, U.PASSWORD_HASH, U.ROLE,
              U.LANDLORD_ID, U.TENANT_ID, U.IS_ACTIVE
       FROM USERS U
       LEFT JOIN TENANTS T
         ON T.TENANT_ID = U.TENANT_ID
       WHERE (
            U.ROLE = 'TENANT'
            AND LOWER(TRIM(T.EMAIL)) = LOWER(:identifier)
          )
          OR (
            U.ROLE IN ('LANDLORD', 'ADMIN')
            AND UPPER(U.USERNAME) = UPPER(:identifier)
          )`,
      { identifier: loginIdentifier },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    const users = result.rows as Array<{
      USER_ID: number;
      USERNAME: string;
      PASSWORD_HASH: string;
      ROLE: "ADMIN" | "LANDLORD" | "TENANT";
      LANDLORD_ID: number | null;
      TENANT_ID: number | null;
      IS_ACTIVE: string;
    }>;

    if (users.length > 1) {
      res.status(401).json({
        success: false,
        message: "This email is linked to more than one tenant account. Please contact your landlord.",
      });
      return;
    }

    const user = users?.[0];

    if (!user || user.IS_ACTIVE !== "Y") {
      res.status(401).json({
        success: false,
        message: user?.ROLE === "TENANT" && user.IS_ACTIVE === "N"
          ? "Your tenant account is not activated yet. Please open the activation link sent to your email."
          : "Invalid username or password, or account is inactive.",
      });
      return;
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.PASSWORD_HASH
    );

    if (!passwordMatches) {
      res.status(401).json({
        success: false,
        message: "Invalid username or password.",
      });
      return;
    }

    const payload = {
      userId: user.USER_ID,
      username: user.USERNAME,
      role: user.ROLE,
      landlordId: user.LANDLORD_ID,
      tenantId: user.TENANT_ID,
    };

    const token = jwt.sign(payload, secret, { expiresIn: "8h" });

    await connection.execute(
      `UPDATE USERS SET LAST_LOGIN = SYSTIMESTAMP
       WHERE USER_ID = :userId`,
      { userId: user.USER_ID },
      { autoCommit: true }
    );

    res.json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        userId: user.USER_ID,
        username: user.USERNAME,
        role: user.ROLE,
        landlordId: user.LANDLORD_ID,
        tenantId: user.TENANT_ID,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to complete login.",
    });
  } finally {
    if (connection) await connection.close();
  }
});

export default router;
