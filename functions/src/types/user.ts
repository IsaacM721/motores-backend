import { Timestamp } from "firebase-admin/firestore";

export interface UserProfile {
  uid: string;
  phone: string;
  passportURL?: string;
  isIdentityVerified: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
