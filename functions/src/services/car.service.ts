import { db } from "../config";
import { Car } from "../types";
import { Errors } from "../utils/errors";
import { FieldValue } from "firebase-admin/firestore";

const carsRef = db.collection("cars");

export async function listActiveCars(): Promise<Car[]> {
  const snapshot = await carsRef
    .where("isActive", "==", true)
    .get();
  return snapshot.docs.map((doc) => ({ docId: doc.id, ...doc.data() } as Car));
}

export async function listAllCars(): Promise<Car[]> {
  const snapshot = await carsRef.get();
  return snapshot.docs.map((doc) => ({ docId: doc.id, ...doc.data() } as Car));
}

export async function getCarById(docId: string): Promise<Car> {
  const doc = await carsRef.doc(docId).get();
  if (!doc.exists) throw Errors.notFound("Car");
  return { docId: doc.id, ...doc.data() } as Car;
}

export async function createCar(data: Omit<Car, "docId">): Promise<string> {
  const docRef = await carsRef.add({
    ...data,
    isActive: true,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return docRef.id;
}

export async function updateCar(
  docId: string,
  data: Partial<Car>
): Promise<void> {
  const doc = await carsRef.doc(docId).get();
  if (!doc.exists) throw Errors.notFound("Car");

  const { docId: _id, ...updateData } = data;
  await carsRef.doc(docId).update({
    ...updateData,
    updatedAt: FieldValue.serverTimestamp(),
  });
}

export async function deleteCar(docId: string): Promise<void> {
  const doc = await carsRef.doc(docId).get();
  if (!doc.exists) throw Errors.notFound("Car");

  await carsRef.doc(docId).update({
    isActive: false,
    updatedAt: FieldValue.serverTimestamp(),
  });
}
