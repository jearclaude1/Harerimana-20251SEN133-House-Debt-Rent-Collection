import { Router, Response } from "express";
import oracledb from "oracledb";
import { getPool } from "../config/db.js";
import {
  authenticateToken,
  authorizeRoles,
  AuthenticatedRequest,
} from "../middleware/auth.js";

const router = Router();
router.use(authenticateToken, authorizeRoles("ADMIN", "LANDLORD"));

function positiveId(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function textValue(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const clean = value.trim();
  return clean.length > 0 && clean.length <= max ? clean : null;
}

function numericValue(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

async function hasAccess(
  connection: oracledb.Connection,
  resource: string,
  id: number,
  req: AuthenticatedRequest
): Promise<boolean> {
  if (req.user!.role === "ADMIN") {
    const tableAndKey: Record<string, string> = {
      properties: "SELECT PROPERTY_ID FROM PROPERTIES WHERE PROPERTY_ID = :id",
      units: "SELECT UNIT_ID FROM UNITS WHERE UNIT_ID = :id",
      tenants: "SELECT TENANT_ID FROM TENANTS WHERE TENANT_ID = :id",
      maintenance_requests: "SELECT MAINTENANCE_ID FROM MAINTENANCE_REQUESTS WHERE MAINTENANCE_ID = :id",
    };
    const sql = tableAndKey[resource];
    if (!sql) return false;
    const result = await connection.execute(sql, { id }, { outFormat: oracledb.OUT_FORMAT_OBJECT });
    return (result.rows?.length ?? 0) > 0;
  }

  const landlordId = Number(req.user!.landlordId);
  if (!Number.isSafeInteger(landlordId) || landlordId <= 0) return false;

  let sql = "";
  if (resource === "properties") {
    sql = "SELECT PROPERTY_ID FROM PROPERTIES WHERE PROPERTY_ID = :id AND LANDLORD_ID = :landlordId";
  } else if (resource === "units") {
    sql = `SELECT U.UNIT_ID FROM UNITS U
           JOIN PROPERTIES P ON P.PROPERTY_ID = U.PROPERTY_ID
           WHERE U.UNIT_ID = :id AND P.LANDLORD_ID = :landlordId`;
  } else if (resource === "tenants") {
    sql = `SELECT T.TENANT_ID FROM TENANTS T
           JOIN LANDLORD_TENANTS LT ON LT.TENANT_ID = T.TENANT_ID
           WHERE T.TENANT_ID = :id AND LT.LANDLORD_ID = :landlordId`;
  } else if (resource === "maintenance_requests") {
    sql = `SELECT MR.MAINTENANCE_ID FROM MAINTENANCE_REQUESTS MR
           JOIN UNITS U ON U.UNIT_ID = MR.UNIT_ID
           JOIN PROPERTIES P ON P.PROPERTY_ID = U.PROPERTY_ID
           WHERE MR.MAINTENANCE_ID = :id AND P.LANDLORD_ID = :landlordId`;
  } else {
    return false;
  }

  const result = await connection.execute(sql, { id, landlordId }, { outFormat: oracledb.OUT_FORMAT_OBJECT });
  return (result.rows?.length ?? 0) > 0;
}

router.put("/:resource/:id", async (req: AuthenticatedRequest, res: Response) => {
  let connection: oracledb.Connection | undefined;
  try {
    const resource = String(req.params.resource);
    const id = positiveId(req.params.id);
    if (!id || !["properties", "units", "tenants", "maintenance_requests"].includes(resource)) {
      res.status(400).json({ success: false, message: "Invalid record type or ID." });
      return;
    }

    connection = await getPool().getConnection();
    if (!(await hasAccess(connection, resource, id, req))) {
      res.status(404).json({ success: false, message: "Record not found or you do not have permission to change it." });
      return;
    }

    let result: oracledb.Result<unknown>;
    if (resource === "properties") {
      const address = textValue(req.body?.address, 500);
      const type = textValue(req.body?.type, 100);
      const squareFootage = numericValue(req.body?.squareFootage);
      const yearBuilt = numericValue(req.body?.yearBuilt);
      if (!address || !type ||
          (req.body?.squareFootage !== "" && req.body?.squareFootage !== null && req.body?.squareFootage !== undefined &&
            (squareFootage === null || squareFootage <= 0)) ||
          (req.body?.yearBuilt !== "" && req.body?.yearBuilt !== null && req.body?.yearBuilt !== undefined &&
            (yearBuilt === null || !Number.isInteger(yearBuilt) || yearBuilt < 1800 || yearBuilt > new Date().getFullYear()))) {
        res.status(400).json({ success: false, message: "Enter a valid property address, type, square footage and year built." });
        return;
      }
      result = await connection.execute(
        `UPDATE PROPERTIES
         SET ADDRESS = :address, TYPE = :propertyType,
             SQUARE_FOOTAGE = :squareFootage, YEAR_BUILT = :yearBuilt
         WHERE PROPERTY_ID = :id
           AND (:isAdmin = 1 OR LANDLORD_ID = :landlordId)`,
        {
          address, propertyType: type,
          squareFootage: { val: squareFootage, type: oracledb.NUMBER },
          yearBuilt: { val: yearBuilt, type: oracledb.NUMBER },
          id, isAdmin: req.user!.role === "ADMIN" ? 1 : 0,
          landlordId: Number(req.user!.landlordId ?? 0),
        },
        { autoCommit: true }
      );
    } else if (resource === "units") {
      const propertyId = positiveId(req.body?.propertyId);
      const unitNumber = textValue(req.body?.unitNumber, 30);
      const bedrooms = numericValue(req.body?.bedrooms);
      const bathrooms = numericValue(req.body?.bathrooms);
      const rentPrice = numericValue(req.body?.rentPrice);
      if (!propertyId || !unitNumber || rentPrice === null || rentPrice <= 0 ||
          (bedrooms !== null && (!Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 99)) ||
          (bathrooms !== null && (bathrooms < 0 || bathrooms > 99.9 || Math.round(bathrooms * 10) !== bathrooms * 10))) {
        res.status(400).json({ success: false, message: "Enter valid unit details and a positive monthly rent." });
        return;
      }
      const propertyCheck = await connection.execute(
        req.user!.role === "ADMIN"
          ? "SELECT PROPERTY_ID FROM PROPERTIES WHERE PROPERTY_ID = :propertyId"
          : "SELECT PROPERTY_ID FROM PROPERTIES WHERE PROPERTY_ID = :propertyId AND LANDLORD_ID = :landlordId",
        req.user!.role === "ADMIN" ? { propertyId } : { propertyId, landlordId: req.user!.landlordId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      if (!propertyCheck.rows?.length) {
        res.status(403).json({ success: false, message: "You cannot assign this unit to that property." });
        return;
      }
      result = await connection.execute(
        `UPDATE UNITS SET PROPERTY_ID = :propertyId, UNIT_NUMBER = :unitNumber,
             BEDROOMS = :bedrooms, BATHROOMS = :bathrooms, RENT_PRICE = :rentPrice
         WHERE UNIT_ID = :id`,
        {
          propertyId, unitNumber,
          bedrooms: { val: bedrooms, type: oracledb.NUMBER },
          bathrooms: { val: bathrooms, type: oracledb.NUMBER },
          rentPrice, id,
        },
        { autoCommit: true }
      );
    } else if (resource === "tenants") {
      const fullName = textValue(req.body?.fullName, 200);
      const contact = textValue(req.body?.contact, 100);
      const email = typeof req.body?.email === "string" && req.body.email.trim() ? req.body.email.trim() : null;
      if (!fullName || !contact || (email !== null && (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))) {
        res.status(400).json({ success: false, message: "Enter a valid tenant name, contact and email address." });
        return;
      }
      result = await connection.execute(
        "UPDATE TENANTS SET FULL_NAME = :fullName, CONTACT = :contact, EMAIL = :email WHERE TENANT_ID = :id",
        { fullName, contact, email, id },
        { autoCommit: true }
      );
    } else {
      const description = textValue(req.body?.description, 500);
      const priority = typeof req.body?.priority === "string" ? req.body.priority.trim().toUpperCase() : "";
      if (!description || !["LOW", "MEDIUM", "HIGH", "URGENT"].includes(priority)) {
        res.status(400).json({ success: false, message: "Enter a description and a valid priority." });
        return;
      }
      result = await connection.execute(
        "UPDATE MAINTENANCE_REQUESTS SET DESCRIPTION = :description, PRIORITY = :priority WHERE MAINTENANCE_ID = :id",
        { description, priority, id },
        { autoCommit: true }
      );
    }

    if (result.rowsAffected === 0) {
      res.status(404).json({ success: false, message: "No record was updated." });
      return;
    }
    res.json({ success: true, message: "Record updated successfully." });
  } catch (error) {
    console.error("Record update error:", error);
    const oracleError = error as { errorNum?: number };
    res.status(400).json({
      success: false,
      message: oracleError.errorNum === 20010
        ? "The database does not allow this change on weekdays or public holidays. Please try on a permitted day."
        : "Unable to update this record. Check its details, relationships and database rules.",
    });
  } finally {
    if (connection) await connection.close();
  }
});

router.delete("/:resource/:id", async (req: AuthenticatedRequest, res: Response) => {
  let connection: oracledb.Connection | undefined;
  try {
    const resource = String(req.params.resource);
    const id = positiveId(req.params.id);
    if (!id || !["properties", "units", "tenants", "maintenance_requests"].includes(resource)) {
      res.status(400).json({ success: false, message: "Invalid record type or ID." });
      return;
    }

    connection = await getPool().getConnection();
    if (!(await hasAccess(connection, resource, id, req))) {
      res.status(404).json({ success: false, message: "Record not found or you do not have permission to delete it." });
      return;
    }

    if (resource === "properties") {
      const dependencies = await connection.execute(
        "SELECT COUNT(*) AS TOTAL FROM UNITS WHERE PROPERTY_ID = :id",
        { id }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      if (Number((dependencies.rows?.[0] as { TOTAL?: number })?.TOTAL ?? 0) > 0) {
        res.status(409).json({ success: false, message: "This property cannot be deleted because it still contains rental units." });
        return;
      }
      await connection.execute("DELETE FROM PROPERTIES WHERE PROPERTY_ID = :id", { id }, { autoCommit: true });
    } else if (resource === "units") {
      const dependencies = await connection.execute(
        `SELECT
           (SELECT COUNT(*) FROM TENANCIES WHERE UNIT_ID = :id) +
           (SELECT COUNT(*) FROM MAINTENANCE_REQUESTS WHERE UNIT_ID = :id) AS TOTAL
         FROM DUAL`,
        { id }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      if (Number((dependencies.rows?.[0] as { TOTAL?: number })?.TOTAL ?? 0) > 0) {
        res.status(409).json({ success: false, message: "This unit cannot be deleted because it has tenancy or maintenance history." });
        return;
      }
      await connection.execute("DELETE FROM UNITS WHERE UNIT_ID = :id", { id }, { autoCommit: true });
    } else if (resource === "tenants") {
      const dependencies = await connection.execute(
        `SELECT COUNT(*) AS TOTAL
         FROM TENANCY_TENANTS WHERE TENANT_ID = :id`,
        { id }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      if (Number((dependencies.rows?.[0] as { TOTAL?: number })?.TOTAL ?? 0) > 0) {
        res.status(409).json({ success: false, message: "This tenant cannot be deleted because a lease or rental history is linked to the account." });
        return;
      }
      await connection.execute("DELETE FROM TENANT_ACCOUNT_ACTIVATIONS WHERE USER_ID IN (SELECT USER_ID FROM USERS WHERE TENANT_ID = :id AND ROLE = 'TENANT')", { id });
      await connection.execute("DELETE FROM USERS WHERE TENANT_ID = :id AND ROLE = 'TENANT'", { id });
      await connection.execute("DELETE FROM LANDLORD_TENANTS WHERE TENANT_ID = :id", { id });
      await connection.execute("DELETE FROM TENANTS WHERE TENANT_ID = :id", { id }, { autoCommit: true });
    } else {
      await connection.execute("DELETE FROM MAINTENANCE_REQUESTS WHERE MAINTENANCE_ID = :id", { id }, { autoCommit: true });
    }

    res.json({ success: true, message: "Record deleted successfully." });
  } catch (error) {
    console.error("Record delete error:", error);
    const oracleError = error as { errorNum?: number };
    res.status(400).json({
      success: false,
      message: oracleError.errorNum === 20010
        ? "The database does not allow deletion on weekdays or public holidays. Please try on a permitted day."
        : "Unable to delete this record. It may have related records or database restrictions.",
    });
  } finally {
    if (connection) await connection.close();
  }
});

export default router;
