import { Request, Response, NextFunction } from "express";
import { auth } from "../config";
import { isAdmin } from "../utils/admin-list";

export interface AuthRequest extends Request {
  uid: string;
}

export async function verifyAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: { code: "UNAUTHORIZED", message: "No token provided" } });
    return;
  }

  try {
    const token = header.split("Bearer ")[1];
    const decoded = await auth.verifyIdToken(token);
    (req as AuthRequest).uid = decoded.uid;
    next();
  } catch {
    res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Invalid token" } });
  }
}

export function verifyAdminRole(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const uid = (req as AuthRequest).uid;
  if (!isAdmin(uid)) {
    res.status(403).json({ error: { code: "FORBIDDEN", message: "Admin access required" } });
    return;
  }
  next();
}
