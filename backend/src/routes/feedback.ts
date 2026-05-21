import { Router, Response } from "express";
import Feedback from "../models/Feedback";
import { protect, AuthRequest } from "../middleware/auth";

const router = Router();
router.use(protect);

// POST /api/feedback
router.post("/", async (req: AuthRequest, res: Response): Promise<void> => {
  const { message, label, planId } = req.body;
  const userId = req.userId!;
  console.log(`[feedback] POST userId=${userId} label=${label} planId=${planId}`);
  try {
    const feedback = await Feedback.create({ userId, message, label, planId });
    console.log(`[feedback] created ${feedback._id}`);
    res.status(201).json(feedback);
  } catch (err) {
    console.error("[feedback] POST error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
