import { FieldValue } from "firebase-admin/firestore";

export async function handleUserCreated(
  snapshot: FirebaseFirestore.DocumentSnapshot,
): Promise<void> {
  const data = snapshot.data();
  if (!data) return;

  const defaults: Record<string, unknown> = {};

  if (!data.isIdentityVerified) {
    defaults.isIdentityVerified = false;
  }
  if (!data.createdAt) {
    defaults.createdAt = FieldValue.serverTimestamp();
  }
  if (!data.updatedAt) {
    defaults.updatedAt = FieldValue.serverTimestamp();
  }

  if (Object.keys(defaults).length > 0) {
    await snapshot.ref.update(defaults);
  }
}
