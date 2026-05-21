import { Router, Response } from "express";
import Plan from "../models/Plan";
import PlanSettings from "../models/PlanSettings";
import Access from "../models/Access";
import User from "../models/User";
import { protect, AuthRequest } from "../middleware/auth";
import { generateBatch1, generateBatch2, generateBatch3, getWeather } from "../lib/gemini";
import { v4 as uuidv4 } from "uuid";

const router = Router();

// Public weather endpoint (no auth) – placed before `protect` so it can be called without a token
router.get("/weather", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const place = (_req.query.place as string) || (_req.body && _req.body.place);
    if (!place) { res.status(400).json({ message: "place query param is required" }); return; }
    console.log(`[plans] PUBLIC GET /weather place=${place}`);
    const weatherData = await getWeather(place as string);
    res.json(weatherData);
  } catch (err) {
    console.error("[plans] PUBLIC GET /weather error:", err);
    if ((err as any).message === "OPENWEATHER_API_KEY not set") {
      res.status(500).json({ message: "OpenWeather API key not configured" });
    } else {
      res.status(500).json({ message: "Failed to fetch weather" });
    }
  }
});

router.use(protect);

// GET /api/plans – get all plans for current user
router.get("/", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    console.log(`[plans] GET / userId=${userId}`);
    const ownPlans = await Plan.find({ userId }).sort({ createdAt: -1 });

    // Shared plans
    const accessRecords = await Access.find({ userId });
    const sharedPlanIds = accessRecords.map((a) => a.planId);
    const sharedPlans = sharedPlanIds.length
      ? await Plan.find({ _id: { $in: sharedPlanIds } }).sort({ createdAt: -1 })
      : [];

    const sharedWithSettings = await Promise.all(
      sharedPlans.map(async (plan) => {
        const settings = await PlanSettings.findOne({ planId: plan._id.toString() });
        return { isSharedPlan: true, ...(settings?.toObject() || {}), ...(plan.toObject() || {}) };
      })
    );

    const ownWithSettings = await Promise.all(
      ownPlans.map(async (plan) => {
        const settings = await PlanSettings.findOne({ planId: plan._id.toString() });
        return { isSharedPlan: false, ...(settings?.toObject() || {}), ...(plan.toObject() || {}) };
      })
    );

    res.json([...ownWithSettings, ...sharedWithSettings]);
  } catch (err) {
    console.error("[plans] GET / error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/plans – create empty or AI plan
router.post("/", async (req: AuthRequest, res: Response): Promise<void> => {
  const { placeName, noOfDays, activityPreferences, fromDate, toDate, companion, isGeneratedUsingAI } = req.body;
  const userId = req.userId!;
  console.log(`[plans] POST / create userId=${userId} place=${placeName} ai=${isGeneratedUsingAI}`);

  try {
    const user = await User.findById(userId);
    if (!user) { res.status(404).json({ message: "User not found" }); return; }

    if (isGeneratedUsingAI) {
      const totalCredits = user.credits + user.freeCredits;
      if (totalCredits <= 0) {
        res.status(402).json({ message: "Insufficient credits" });
        return;
      }
    }

    const plan = await Plan.create({
      userId,
      isGeneratedUsingAI: Boolean(isGeneratedUsingAI),
      nameoftheplace: placeName,
      userPrompt: `Travel to ${placeName} for ${noOfDays} days`,
      abouttheplace: "",
      adventuresactivitiestodo: [],
      topplacestovisit: [],
      packingchecklist: [],
      localcuisinerecommendations: [],
      besttimetovisit: "",
      itinerary: [],
      contentGenerationState: {
        imagination: !isGeneratedUsingAI,
        abouttheplace: !isGeneratedUsingAI,
        adventuresactivitiestodo: !isGeneratedUsingAI,
        topplacestovisit: !isGeneratedUsingAI,
        itinerary: !isGeneratedUsingAI,
        localcuisinerecommendations: !isGeneratedUsingAI,
        packingchecklist: !isGeneratedUsingAI,
        besttimetovisit: !isGeneratedUsingAI,
      },
    });

    await PlanSettings.create({
      userId,
      planId: plan._id.toString(),
      activityPreferences: activityPreferences || [],
      fromDate,
      toDate,
      companion,
      isPublished: false,
    });

    if (isGeneratedUsingAI) {
      if (user.freeCredits > 0) {
        await User.findByIdAndUpdate(userId, { $inc: { freeCredits: -1 } });
      } else {
        await User.findByIdAndUpdate(userId, { $inc: { credits: -1 } });
      }

      // Generate content asynchronously
      generatePlanContent(plan._id.toString(), placeName, { userPrompt: `Travel to ${placeName} for ${noOfDays} days`, activityPreferences, fromDate, toDate, companion });
    }

    console.log(`[plans] plan created ${plan._id} for userId=${userId}`);
    res.status(201).json({ planId: plan._id.toString() });
  } catch (err) {
    console.error("[plans] POST / error:", err);
    res.status(500).json({ message: "Server error creating plan" });
  }
});

// GET /api/plans/community – public community plans
router.get("/community", async (req: AuthRequest, res: Response): Promise<void> => {
  console.log("[plans] GET /community");
  try {
    const publishedSettings = await PlanSettings.find({ isPublished: true }).sort({ createdAt: -1 }).limit(50);
    const planIds = publishedSettings.map((s) => s.planId);
    const plans = await Plan.find({ _id: { $in: planIds } });

    const result = plans.map((plan) => {
      const settings = publishedSettings.find((s) => s.planId === plan._id.toString());
      return { ...plan.toObject(), ...(settings?.toObject() || {}) };
    });

    res.json(result);
  } catch (err) {
    console.error("[plans] GET /community error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/plans/public – paginated public plans
router.get("/public", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt((req.query.page as string) || "0", 10);
    const limit = parseInt((req.query.limit as string) || "8", 10);
    const companion = req.query.companion as string | undefined;

    const query: any = { isPublished: true };
    if (companion) query.companionId = companion;

    const publishedSettings = await PlanSettings.find(query)
      .sort({ createdAt: -1 })
      .skip(page * limit)
      .limit(limit);

    const planIds = publishedSettings.map((s) => s.planId);
    const plans = await Plan.find({ _id: { $in: planIds } });

    const result = plans.map((plan) => {
      const settings = publishedSettings.find((s) => s.planId === plan._id.toString());
      return {  ...(settings?.toObject() || {}), ...(plan.toObject() || {}) };
    });

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/plans/weather – get current weather for a place
router.get("/weather", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const place = req.query.place as string;
    if (!place) { res.status(400).json({ message: "place query param is required" }); return; }
    console.log(`[plans] GET /weather place=${place}`);
    const weatherData = await getWeather(place);
    console.log(`[plans] weather fetched cod=${weatherData?.cod}`);
    res.json(weatherData);
  } catch (err) {
    console.error("[plans] GET /weather error:", err);
    res.status(500).json({ message: "Failed to fetch weather" });
  }
});

// GET /api/plans/:id
router.get("/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    console.log(`[plans] GET /${id} userId=${userId}`);

    const plan = await Plan.findById(id);
    if (!plan) { console.warn(`[plans] GET /${id} not found`); res.status(404).json({ message: "Plan not found" }); return; }

    const isOwner = plan.userId === userId;
    const sharedAccess = isOwner ? null : await Access.findOne({ planId: id, userId });

    if (!isOwner && !sharedAccess) {
      console.warn(`[plans] GET /${id} access denied userId=${userId}`);
      res.status(403).json({ message: "Access denied" });
      return;
    }
    console.log(`[plans] GET /${id} OK isOwner=${isOwner}`);
    const settings = await PlanSettings.findOne({ planId: id });
    res.json({
      ...plan.toObject(),
      isSharedPlan: !isOwner,
      ...(settings?.toObject() || {}),
    });
  } catch (err) {
    console.error("[plans] GET /:id error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/plans/:id/public – public plan view (no auth needed for community plans)
router.get("/:id/public", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const plan = await Plan.findById(id);
    if (!plan) { res.status(404).json({ message: "Plan not found" }); return; }

    const settings = await PlanSettings.findOne({ planId: id });
    if (!settings?.isPublished) {
      res.status(403).json({ message: "Plan is not public" });
      return;
    }

    res.json({ ...plan.toObject(), ...(settings?.toObject() || {}) });
  } catch (err) {
    console.error("[plans] GET /:id/public error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// PUT /api/plans/:id – update a field of the plan
router.put("/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    const { key, data } = req.body;
    console.log(`[plans] PUT /${id} key=${key} userId=${userId}`);

    const plan = await Plan.findById(id);
    if (!plan) { console.warn(`[plans] PUT /${id} not found`); res.status(404).json({ message: "Plan not found" }); return; }
    if (plan.userId !== userId) { console.warn(`[plans] PUT /${id} access denied`); res.status(403).json({ message: "Access denied" }); return; }

    const allowedKeys = [
      "abouttheplace", "besttimetovisit", "adventuresactivitiestodo",
      "packingchecklist", "localcuisinerecommendations", "topplacestovisit", "itinerary"
    ];

    if (!allowedKeys.includes(key)) {
      res.status(400).json({ message: "Invalid field" });
      return;
    }

    await Plan.findByIdAndUpdate(id, { [key]: data });
    console.log(`[plans] PUT /${id} updated key=${key}`);
    res.json({ success: true });
  } catch (err) {
    console.error("[plans] PUT /:id error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/plans/:id
router.delete("/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    console.log(`[plans] DELETE /${id} userId=${userId}`);

    const plan = await Plan.findById(id);
    if (!plan) { console.warn(`[plans] DELETE /${id} not found`); res.status(404).json({ message: "Plan not found" }); return; }
    if (plan.userId !== userId) { console.warn(`[plans] DELETE /${id} access denied`); res.status(403).json({ message: "Access denied" }); return; }

    await Plan.findByIdAndDelete(id);
    await PlanSettings.deleteOne({ planId: id });
    await Access.deleteMany({ planId: id });
    console.log(`[plans] DELETE /${id} done`);

    res.json({ success: true });
  } catch (err) {
    console.error("[plans] DELETE /:id error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/plans/:id/users – get all users for a plan
router.get("/:id/users", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const plan = await Plan.findById(id);
    if (!plan) { res.status(404).json({ message: "Plan not found" }); return; }

    const accessRecords = await Access.find({ planId: id });
    const userIds = [plan.userId, ...accessRecords.map((a) => a.userId)];
    const users = await User.find({ _id: { $in: userIds } }).select("-password");

    const currentUserId = req.userId!;
    res.json(users.map((u) => ({
      userId: (u._id as any).toString(),
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      IsCurrentUser: (u._id as any).toString() === currentUserId,
    })));
  } catch (err) {
    console.error("[plans] GET /:id/users error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/plans/:id/regenerate – regenerate AI content for a plan
router.post("/:id/regenerate", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    console.log(`[plans] POST /${id}/regenerate userId=${userId}`);
    const plan = await Plan.findById(id);
    if (!plan) { console.warn(`[plans] regenerate /${id} not found`); res.status(404).json({ message: "Plan not found" }); return; }
    if (plan.userId !== userId) { console.warn(`[plans] regenerate /${id} access denied`); res.status(403).json({ message: "Access denied" }); return; }

    const settings = await PlanSettings.findOne({ planId: id });
    generatePlanContent(id, plan.nameoftheplace, {
      userPrompt: plan.userPrompt,
      activityPreferences: settings?.activityPreferences,
      fromDate: settings?.fromDate,
      toDate: settings?.toDate,
      companion: settings?.companion,
    });

    res.json({ message: "Regeneration started" });
  } catch (err) {
    console.error("[plans] POST /:id/regenerate error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// PUT /api/plans/:id/place – update a top place coordinate
router.put("/:id/place", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    const { placeId, name, lat, lng } = req.body;

    const plan = await Plan.findById(id);
    if (!plan) { res.status(404).json({ message: "Plan not found" }); return; }
    if (plan.userId !== userId) { res.status(403).json({ message: "Access denied" }); return; }

    const updated = plan.topplacestovisit.map((p: any) =>
      p._id?.toString() === placeId ? { ...p.toObject(), name, coordinates: { lat, lng } } : p
    );

    await Plan.findByIdAndUpdate(id, { topplacestovisit: updated });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/plans/:id/place – add a new top place to visit
router.post("/:id/place", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    const { name, lat, lng } = req.body;

    const plan = await Plan.findById(id);
    if (!plan) { res.status(404).json({ message: "Plan not found" }); return; }
    if (plan.userId !== userId) { res.status(403).json({ message: "Access denied" }); return; }

    plan.topplacestovisit.push({ name, coordinates: { lat, lng } } as any);
    await plan.save();
    console.log(`[plans] POST /${id}/place added ${name}`);
    res.json({ success: true });
  } catch (err) {
    console.error("[plans] POST /:id/place error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/plans/:id/itinerary-day – add a new itinerary day
router.post("/:id/itinerary-day", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    const { newDay } = req.body;

    const plan = await Plan.findById(id);
    if (!plan) { res.status(404).json({ message: "Plan not found" }); return; }
    if (plan.userId !== userId) { res.status(403).json({ message: "Access denied" }); return; }

    plan.itinerary.push(newDay);
    await plan.save();
    console.log(`[plans] POST /${id}/itinerary-day added`);
    res.json({ success: true });
  } catch (err) {
    console.error("[plans] POST /:id/itinerary-day error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/plans/:id/itinerary-day/:dayIndex
router.delete("/:id/itinerary-day/:dayIndex", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id, dayIndex } = req.params;
    const userId = req.userId!;

    const plan = await Plan.findById(id);
    if (!plan) { res.status(404).json({ message: "Plan not found" }); return; }
    if (plan.userId !== userId) { res.status(403).json({ message: "Access denied" }); return; }

    plan.itinerary.splice(Number(dayIndex), 1);
    await plan.save();
    console.log(`[plans] DELETE /${id}/itinerary-day/${dayIndex}`);
    res.json({ success: true });
  } catch (err) {
    console.error("[plans] DELETE /:id/itinerary-day/:dayIndex error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/plans/:id/itinerary-day – delete by title
router.delete("/:id/itinerary-day", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    const { title } = req.body;

    const plan = await Plan.findById(id);
    if (!plan) { res.status(404).json({ message: "Plan not found" }); return; }
    if (plan.userId !== userId) { res.status(403).json({ message: "Access denied" }); return; }

    plan.itinerary = plan.itinerary.filter((day: any) => day.title !== title) as any;
    await plan.save();
    console.log(`[plans] DELETE /${id}/itinerary-day title="${title}"`);
    res.json({ success: true });
  } catch (err) {
    console.error("[plans] DELETE /:id/itinerary-day error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Background content generation
const generatePlanContent = async (
  planId: string,
  placeName: string,
  input: { userPrompt: string; activityPreferences?: string[]; fromDate?: number; toDate?: number; companion?: string }
) => {
  console.log(`[gemini] starting generation planId=${planId} place=${placeName}`);

  // Run batches sequentially to avoid burst rate limits
  try {
    const batch1 = await generateBatch1(`Travel to ${placeName}: ${input.userPrompt}`);
    console.log(`[gemini] batch1 done planId=${planId}`);
    await Plan.findByIdAndUpdate(planId, {
      abouttheplace: batch1.abouttheplace || "",
      besttimetovisit: batch1.besttimetovisit || "",
      "contentGenerationState.abouttheplace": true,
      "contentGenerationState.besttimetovisit": true,
    });
  } catch (err) {
    console.error(`[gemini] batch1 error planId=${planId}:`, err);
  }

  try {
    const batch2 = await generateBatch2(input);
    console.log(`[gemini] batch2 done planId=${planId}`);
    await Plan.findByIdAndUpdate(planId, {
      adventuresactivitiestodo: batch2.adventuresactivitiestodo || [],
      localcuisinerecommendations: batch2.localcuisinerecommendations || [],
      packingchecklist: batch2.packingchecklist || [],
      "contentGenerationState.adventuresactivitiestodo": true,
      "contentGenerationState.localcuisinerecommendations": true,
      "contentGenerationState.packingchecklist": true,
    });
  } catch (err) {
    console.error(`[gemini] batch2 error planId=${planId}:`, err);
  }

  try {
    const batch3 = await generateBatch3(input);
    console.log(`[gemini] batch3 done planId=${planId}`);
    await Plan.findByIdAndUpdate(planId, {
      itinerary: batch3.itinerary || [],
      topplacestovisit: batch3.topplacestovisit || [],
      "contentGenerationState.itinerary": true,
      "contentGenerationState.topplacestovisit": true,
      "contentGenerationState.imagination": true,
    });
    console.log(`[gemini] all batches complete planId=${planId}`);
  } catch (err) {
    console.error(`[gemini] batch3 error planId=${planId}:`, err);
  }
};

export default router;
