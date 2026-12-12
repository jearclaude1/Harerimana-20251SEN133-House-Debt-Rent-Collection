
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: number;
    username: string;
    role: "ADMIN" | "LANDLORD" | "TENANT";
    landlordId: number | null;
    tenantId: number | null;
  };
}

interface TokenPayload {
  userId: number;
  username: string;
  role: "ADMIN" | "LANDLORD" | "TENANT";
  landlordId: number | null;
  tenantId: number | null;
}

export function authenticateToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.substring(7)
    : null;

  if (!token) {
    res.status(401).json({
      success: false,
      message: "Authentication required. Please log in.",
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

  try {
    const decoded = jwt.verify(token, secret) as TokenPayload;

    req.user = decoded;
    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
}

export function authorizeRoles(
  ...allowedRoles: Array<"ADMIN" | "LANDLORD" | "TENANT">
) {
  return (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
      });
      return;
    }

    next();
  };
}
