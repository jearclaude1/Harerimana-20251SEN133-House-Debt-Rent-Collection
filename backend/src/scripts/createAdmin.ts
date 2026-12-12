
import readline from "node:readline";
import oracledb from "oracledb";
import bcrypt from "bcryptjs";
import { connectDatabase, getPool } from "../config/db.js";

function askText(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function askPassword(question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const input = process.stdin;

    if (!input.isTTY || typeof input.setRawMode !== "function") {
      reject(new Error("Run this script directly in a Windows terminal."));
      return;
    }

    readline.emitKeypressEvents(input);
    input.setRawMode(true);
    input.resume();

    let password = "";

    process.stdout.write(question);

    const cleanup = () => {
      input.removeListener("keypress", onKeyPress);
      input.setRawMode(false);
      process.stdout.write("\n");
    };

    const onKeyPress = (character: string, key: readline.Key) => {
      if (key.ctrl && key.name === "c") {
        cleanup();
        reject(new Error("Setup cancelled."));
        return;
      }

      if (key.name === "return" || key.name === "enter") {
        cleanup();
        resolve(password);
        return;
      }

      if (key.name === "backspace") {
        password = password.slice(0, -1);
        return;
      }

      if (character && !key.ctrl && !key.meta) {
        password += character;
      }
    };

    input.on("keypress", onKeyPress);
  });
}

async function createAdmin() {
  let connected = false;

  try {
    await connectDatabase();
    connected = true;

    const pool = getPool();
    const existing = await pool.getConnection();

    try {
      const result = await existing.execute(
        `SELECT COUNT(*) AS TOTAL
         FROM USERS
         WHERE ROLE = 'ADMIN'`,
        [],
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const rows = result.rows as Array<{ TOTAL: number }>;
      const total = Number(rows[0]?.TOTAL ?? 0);

      if (total > 0) {
        console.log("An administrator account already exists.");
        console.log("First administrator setup is disabled.");
        return;
      }
    } finally {
      await existing.close();
    }

    const username = await askText("Administrator username: ");

    if (!username || username.length > 100) {
      throw new Error("Username must contain 1 to 100 characters.");
    }

    const password = await askPassword(
      "Administrator password (minimum 4 characters): "
    );

    if (password.length < 4) {
      throw new Error("Password must contain at least 4 characters.");
    }

    const confirmation = await askPassword("Confirm password: ");

    if (password !== confirmation) {
      throw new Error("Passwords do not match.");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const connection = await pool.getConnection();

    try {
      await connection.execute(
        `INSERT INTO USERS (
            USERNAME,
            PASSWORD_HASH,
            ROLE,
            LANDLORD_ID,
            TENANT_ID,
            IS_ACTIVE,
            CREATED_AT
         )
         VALUES (
            :username,
            :passwordHash,
            'ADMIN',
            NULL,
            NULL,
            'Y',
            SYSTIMESTAMP
         )`,
        {
          username,
          passwordHash,
        },
        { autoCommit: true }
      );

      console.log("\nAdministrator account created successfully.");
      console.log(`Username: ${username}`);
      console.log("Role: ADMIN");
      console.log("Active: Y");
      console.log("Your password was securely hashed.");
    } finally {
      await connection.close();
    }
  } catch (error) {
    console.error("\nAdministrator setup failed:", error);
    process.exitCode = 1;
  } finally {
    if (connected) {
      try {
        await getPool().close(0);
      } catch {
        // Ignore pool cleanup errors.
      }
    }
  }
}

createAdmin();
