import { Router } from "express";
import { z } from "zod";
import { verifyAuth, verifyAdminRole } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import * as carService from "../services/car.service";

const router = Router();

const carSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  priceLevel: z.string().min(1),
  neighborhood: z.string().min(1),
  isAvailable: z.boolean(),
  availableFrom: z.string(),
  details: z.string(),
  address: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  photoURLs: z.array(z.string()).default([]),
  logo: z.object({
    r: z.number(),
    g: z.number(),
    b: z.number(),
    initials: z.string(),
  }),
});

const carUpdateSchema = carSchema.partial();

// Public: list active cars
router.get("/", async (_req, res, next) => {
  try {
    const cars = await carService.listActiveCars();
    res.json({ cars });
  } catch (err) {
    next(err);
  }
});

// Public: get single car
router.get("/:id", async (req, res, next) => {
  try {
    const car = await carService.getCarById(req.params.id as string);
    res.json({ car });
  } catch (err) {
    next(err);
  }
});

// Admin: create car
router.post(
  "/",
  verifyAuth,
  verifyAdminRole,
  validateBody(carSchema),
  async (req, res, next) => {
    try {
      const docId = await carService.createCar(req.body);
      res.status(201).json({ docId });
    } catch (err) {
      next(err);
    }
  }
);

// Admin: update car
router.patch(
  "/:id",
  verifyAuth,
  verifyAdminRole,
  validateBody(carUpdateSchema),
  async (req, res, next) => {
    try {
      await carService.updateCar(req.params.id as string, req.body);
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);

// Admin: soft-delete car
router.delete(
  "/:id",
  verifyAuth,
  verifyAdminRole,
  async (req, res, next) => {
    try {
      await carService.deleteCar(req.params.id as string);
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);

// Admin: list all cars (including inactive)
router.get(
  "/admin/all",
  verifyAuth,
  verifyAdminRole,
  async (_req, res, next) => {
    try {
      const cars = await carService.listAllCars();
      res.json({ cars });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
