import { Router } from "express";
import { z } from "zod";
import { AuthRequest, verifyAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import * as userService from "../services/user.service";

const router = Router();

const updateUserSchema = z.object({
  phone: z.string().min(10).optional(),
});

// Get current user profile
router.get("/me", verifyAuth, async (req, res, next) => {
  try {
    const uid = (req as AuthRequest).uid;
    const profile = await userService.getUserProfile(uid);
    res.json({ profile });
  } catch (err) {
    next(err);
  }
});

// Update current user profile
router.patch(
  "/me",
  verifyAuth,
  validateBody(updateUserSchema),
  async (req, res, next) => {
    try {
      const uid = (req as AuthRequest).uid;
      await userService.updateUserProfile(uid, req.body);
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
