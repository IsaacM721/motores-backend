import { db } from "../config";
import { UserProfile } from "../types";
import { Errors } from "../utils/errors";
import { FieldValue } from "firebase-admin/firestore";

const usersRef = db.collection("users");

export async function getUserProfile(uid: string): Promise<UserProfile> {
  const doc = await usersRef.doc(uid).get();
  if (!doc.exists) throw Errors.notFound("User");
  return doc.data() as UserProfile;
}

export async function updateUserProfile(
  uid: string,
  data: { phone?: string }
): Promise<void> {
  const doc = await usersRef.doc(uid).get();
  if (!doc.exists) throw Errors.notFound("User");

  await usersRef.doc(uid).update({
    ...data,
    updatedAt: FieldValue.serverTimestamp(),
  });
}

export async function createUserProfile(
  uid: string,
  phone: string
): Promise<void> {
  await usersRef.doc(uid).set({
    uid,
    phone,
    isIdentityVerified: false,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
}
