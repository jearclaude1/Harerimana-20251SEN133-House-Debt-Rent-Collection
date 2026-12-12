import { Router, Response } from "express";
import oracledb from "oracledb";
import { getPool } from "../config/db.js";
import {
  authenticateToken,
  AuthenticatedRequest,
  authorizeRoles,
} from "../middleware/auth.js";

const router = Router();

router.use(authenticateToken);

// Administrators can view all units. Landlords can view units in their own properties.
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
          ? `SELECT U.UNIT_ID, U.PROPERTY_ID, U.UNIT_NUMBER, U.BEDROOMS,
                    U.BATHROOMS, U.RENT_PRICE
             FROM UNITS U
             ORDER BY U.UNIT_ID
             FETCH FIRST 200 ROWS ONLY`
          : `SELECT U.UNIT_ID, U.PROPERTY_ID, U.UNIT_NUMBER, U.BEDROOMS,
                    U.BATHROOMS, U.RENT_PRICE
             FROM UNITS U
             INNER JOIN PROPERTIES P ON P.PROPERTY_ID = U.PROPERTY_ID
             WHERE P.LANDLORD_ID = :landlordId
             ORDER BY U.UNIT_ID
             FETCH FIRST 200 ROWS ONLY`,
        isAdmin ? [] : { landlordId: req.user!.landlordId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const units = result.rows ?? [];
      res.json({ success: true, count: units.length, rows: units, units });
    } catch (error) {
      console.error("GET /api/units error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to retrieve rental units.",
      });
    } finally {
      if (connection) await connection.close();
    }
  }
);

// Create a unit only under a property the authenticated landlord owns.
router.post(
  "/",
  authorizeRoles("ADMIN", "LANDLORD"),
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      const propertyId = Number(req.body.propertyId);
      const unitNumber =
        typeof req.body.unitNumber === "string" ? req.body.unitNumber.trim() : "";
      const bedroomsInput = req.body.bedrooms;
      const bathroomsInput = req.body.bathrooms;
      const rentPrice = Number(req.body.rentPrice);

      if (!Number.isInteger(propertyId) || propertyId <= 0) {
        res.status(400).json({
          success: false,
          message: "Select a valid property.",
        });
        return;
      }

      // UNITS.UNIT_NUMBER is VARCHAR2(30) in the supplied Oracle DDL.
      if (!unitNumber || unitNumber.length > 30) {
        res.status(400).json({
          success: false,
          message: "Enter a unit number or name (maximum 30 characters).",
        });
        return;
      }

      // Bedrooms are optional in the database (NUMBER(2)).
      const bedrooms =
        bedroomsInput === null || bedroomsInput === undefined || bedroomsInput === ""
          ? null
          : Number(bedroomsInput);

      if (
        bedrooms !== null &&
        (!Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 99)
      ) {
        res.status(400).json({
          success: false,
          message: "Bedrooms must be a whole number from 0 to 99.",
        });
        return;
      }

      // Bathrooms are optional and NUMBER(3,1), so values such as 1.5 are valid.
      const bathrooms =
        bathroomsInput === null || bathroomsInput === undefined || bathroomsInput === ""
          ? null
          : Number(bathroomsInput);

      if (
        bathrooms !== null &&
        (!Number.isFinite(bathrooms) ||
          bathrooms < 0 ||
          bathrooms > 99.9 ||
          Math.round(bathrooms * 10) !== bathrooms * 10)
      ) {
        res.status(400).json({
          success: false,
          message: "Bathrooms must be from 0 to 99.9, in steps of 0.1.",
        });
        return;
      }

      if (!Number.isFinite(rentPrice) || rentPrice <= 0 || rentPrice > 9999999999.99) {
        res.status(400).json({
          success: false,
          message: "Enter a valid monthly rent amount greater than zero.",
        });
        return;
      }

      connection = await getPool().getConnection();
      const isAdmin = req.user!.role === "ADMIN";

      const propertyCheck = await connection.execute(
        isAdmin
          ? `SELECT PROPERTY_ID FROM PROPERTIES WHERE PROPERTY_ID = :propertyId`
          : `SELECT PROPERTY_ID
             FROM PROPERTIES
             WHERE PROPERTY_ID = :propertyId
               AND LANDLORD_ID = :landlordId`,
        isAdmin
          ? { propertyId }
          : { propertyId, landlordId: req.user!.landlordId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      if (!propertyCheck.rows || propertyCheck.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: "Property not found or you do not have permission to add units to it.",
        });
        return;
      }

      await connection.execute(
        `INSERT INTO UNITS (
           PROPERTY_ID, UNIT_NUMBER, BEDROOMS, BATHROOMS, RENT_PRICE
         ) VALUES (
           :propertyId, :unitNumber, :bedrooms, :bathrooms, :rentPrice
         )`,
        {
          propertyId: { val: propertyId, type: oracledb.NUMBER },
          unitNumber: {
            val: unitNumber,
            type: oracledb.STRING,
            maxSize: 30,
          },
          bedrooms: { val: bedrooms, type: oracledb.NUMBER },
          bathrooms: { val: bathrooms, type: oracledb.NUMBER },
          rentPrice: { val: rentPrice, type: oracledb.NUMBER },
        },
        { autoCommit: true }
      );

      res.status(201).json({
        success: true,
        message: "Rental unit registered successfully.",
      });
    } catch (error) {
      console.error("POST /api/units error:", error);
      res.status(400).json({
        success: false,
        message:
          "Unable to register this unit. Check the details and ensure the database permits this operation today.",
      });
    } finally {
      if (connection) await connection.close();
    }
  }
);

export default router;