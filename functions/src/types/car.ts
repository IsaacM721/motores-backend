import { Timestamp } from "firebase-admin/firestore";

export interface CarLogo {
  r: number;
  g: number;
  b: number;
  initials: string;
}

export interface Car {
  docId?: string;
  name: string;
  type: string;
  priceLevel: string;
  neighborhood: string;
  isAvailable: boolean;
  availableFrom: string;
  details: string;
  address: string;
  latitude: number;
  longitude: number;
  photoURLs: string[];
  logo: CarLogo;
  isActive: boolean;
}

export interface CarDocument extends Car {
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
