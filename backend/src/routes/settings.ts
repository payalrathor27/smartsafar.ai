import { Router, Response } from "express";
import PlanSettings from "../models/PlanSettings";
import { protect, AuthRequest } from "../middleware/auth";

const router = Router();
router.use(protect);

// GET /api/settings/:planId
router.get("/:planId", async (req: AuthRequest, res: Response): Promise<void> => {
  console.log(`[settings] GET planId=${req.params.planId}`);
  try {
    const settings = await PlanSettings.findOne({ planId: req.params.planId });
    res.json(settings || {});
  } catch (err) {
    console.error("[settings] GET error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// PUT /api/settings/:planId
router.put("/:planId", async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!;
  const { planId } = req.params;
  const { currencyCode, activityPreferences, fromDate, toDate, companion, isPublished } = req.body;
  console.log(`[settings] PUT planId=${planId} userId=${userId} isPublished=${isPublished}`);

  try {
    const settings = await PlanSettings.findOneAndUpdate(
      { planId, userId },
      { $set: { currencyCode, activityPreferences, fromDate, toDate, companion, isPublished } },
      { new: true, upsert: true }
    );
    console.log(`[settings] updated planId=${planId}`);
    res.json(settings);
  } catch (err) {
    console.error("[settings] PUT error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
