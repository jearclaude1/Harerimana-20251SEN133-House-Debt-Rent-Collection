import { Router, Response } from "express";
import oracledb from "oracledb";
import { getPool } from "../config/db.js";
import {
  authenticateToken,
  AuthenticatedRequest,
  authorizeRoles,
} from "../middleware/auth.js";

const router = Router();

// All property records require authentication.
router.use(authenticateToken);

// GET properties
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
          ? `SELECT *
             FROM PROPERTIES
             ORDER BY PROPERTY_ID
             FETCH FIRST 200 ROWS ONLY`
          : `SELECT *
             FROM PROPERTIES
             WHERE LANDLORD_ID = :landlordId
             ORDER BY PROPERTY_ID
             FETCH FIRST 200 ROWS ONLY`,
        isAdmin
          ? []
          : { landlordId: req.user!.landlordId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const properties = result.rows ?? [];

      res.json({
        success: true,
        count: properties.length,
        rows: properties,
        properties,
      });
    } catch (error) {
      console.error("PROPERTIES API GET error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to retrieve properties records.",
      });
    } finally {
      if (connection) {
        await connection.close();
      }
    }
  }
);

// CREATE property
router.post(
  "/",
  authorizeRoles("ADMIN", "LANDLORD"),
  async (req: AuthenticatedRequest, res: Response) => {
    let connection: oracledb.Connection | undefined;

    try {
      const { address, type, squareFootage, yearBuilt } = req.body;

      if (
        typeof address !== "string" ||
        !address.trim() ||
        typeof type !== "string" ||
        !type.trim()
      ) {
        res.status(400).json({
          success: false,
          message: "Property address and type are required.",
        });
        return;
      }

      const isAdmin = req.user!.role === "ADMIN";
      let landlordId: number;

      if (isAdmin) {
        landlordId = Number(req.body.landlordId);

        if (!Number.isInteger(landlordId) || landlordId <= 0) {
          res.status(400).json({
            success: false,
            message: "A valid landlord ID is required.",
          });
          return;
        }
      } else {
        // Never trust a landlord ID sent by the browser.
        landlordId = Number(req.user!.landlordId);

        if (!Number.isInteger(landlordId) || landlordId <= 0) {
          res.status(403).json({
            success: false,
            message: "Your account is not linked to a valid landlord record.",
          });
          return;
        }
      }

      const parsedSquareFootage =
        squareFootage === null || squareFootage === undefined || squareFootage === ""
          ? null
          : Number(squareFootage);

      const parsedYearBuilt =
        yearBuilt === null || yearBuilt === undefined || yearBuilt === ""
          ? null
          : Number(yearBuilt);

      if (
        parsedSquareFootage !== null &&
        (!Number.isFinite(parsedSquareFootage) || parsedSquareFootage <= 0)
      ) {
        res.status(400).json({
          success: false,
          message: "Square footage must be a positive number.",
        });
        return;
      }

      if (
        parsedYearBuilt !== null &&
        (!Number.isInteger(parsedYearBuilt) ||
          parsedYearBuilt < 1800 ||
          parsedYearBuilt > new Date().getFullYear())
      ) {
        res.status(400).json({
          success: false,
          message: "Enter a valid year built.",
        });
        return;
      }

      connection = await getPool().getConnection();

      await connection.execute(
        `INSERT INTO PROPERTIES (
           LANDLORD_ID,
           ADDRESS,
           TYPE,
           SQUARE_FOOTAGE,
           YEAR_BUILT
         ) VALUES (
           :landlordId,
           :address,
           :propertyType,
           :squareFootage,
           :yearBuilt
         )`,
        {
          landlordId: {
            val: landlordId,
            type: oracledb.NUMBER,
          },
          address: {
            val: address.trim(),
            type: oracledb.STRING,
            maxSize: 500,
          },
          propertyType: {
            val: type.trim(),
            type: oracledb.STRING,
            maxSize: 100,
          },
          squareFootage: {
            val: parsedSquareFootage,
            type: oracledb.NUMBER,
          },
          yearBuilt: {
            val: parsedYearBuilt,
            type: oracledb.NUMBER,
          },
        },
        { autoCommit: true }
      );

      res.status(201).json({
        success: true,
        message: "Property registered successfully.",
      });
    } catch (error) {
      console.error("PROPERTIES API POST error:", error);

      res.status(400).json({
        success: false,
        message:
          "Unable to register the property. Check the property details and database rules, including permitted days for property changes.",
      });
    } finally {
      if (connection) {
        await connection.close();
      }
    }
  }
);

export default router;