
import { Router, Request, Response } from "express";
import oracledb from "oracledb";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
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
        message: "Username and password are required.",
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

    const result = await connection.execute(
      `SELECT USER_ID, USERNAME, PASSWORD_HASH, ROLE,
              LANDLORD_ID, TENANT_ID, IS_ACTIVE
       FROM USERS
       WHERE USERNAME = :username`,
      { username: username.trim() },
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

    const user = users?.[0];

    if (!user || user.IS_ACTIVE !== "Y") {
      res.status(401).json({
        success: false,
        message: "Invalid username or password, or account is inactive.",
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
