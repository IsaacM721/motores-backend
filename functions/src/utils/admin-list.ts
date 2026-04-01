import { adminUids } from "../config";

export function isAdmin(uid: string): boolean {
  const uids = adminUids.value().split(",").map((s) => s.trim()).filter(Boolean);
  return uids.includes(uid);
}
