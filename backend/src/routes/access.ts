import { Router, Response } from "express";
import Access from "../models/Access";
import User from "../models/User";
import Plan from "../models/Plan";
import { protect, AuthRequest } from "../middleware/auth";
import crypto from "crypto";
import { sendInviteEmail } from "../lib/mailer";

// In-memory token store (use Redis/DB in production)
const inviteTokens = new Map<string, { planId: string; email: string; expiresAt: number }>();

const router = Router();
router.use(protect);

// POST /api/access/invite – create invite token
router.post("/invite", async (req: AuthRequest, res: Response): Promise<void> => {
  const { planId, email } = req.body;
  console.log(`[access] POST /invite planId=${planId} email=${email}`);

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
  inviteTokens.set(token, { planId, email, expiresAt });

  const inviteUrl = `${process.env.CLIENT_URL}/dashboard/join?token=${token}`;
  console.log(`[access] invite token created for ${email}`);

  // Send invite email (non-blocking – failure won't break the response)
  try {
    const [plan, inviter] = await Promise.all([
      Plan.findById(planId).select("nameoftheplace"),
      User.findById(req.userId!).select("firstName lastName email"),
    ]);

    const planName = plan?.nameoftheplace ?? "a travel plan";
    const inviterName =
      inviter?.firstName
        ? `${inviter.firstName}${inviter.lastName ? " " + inviter.lastName : ""}`
        : (inviter?.email ?? "Someone");

    await sendInviteEmail({ to: email, inviterName, planName, inviteUrl });
  } catch (mailErr) {
    console.error("[access] failed to send invite email:", mailErr);
    // Do not fail the request – token is already stored
  }

  res.json({ token, inviteUrl });
});

// POST /api/access/join – join via token
router.post("/join", async (req: AuthRequest, res: Response): Promise<void> => {
  const { token } = req.body;
  const userId = req.userId!;
  const user = req.user!;

  const invite = inviteTokens.get(token);
  if (!invite || invite.expiresAt < Date.now()) {
    console.warn(`[access] POST /join invalid/expired token`);
    res.status(400).json({ message: "Invalid or expired invite token" });
    return;
  }

  try {
    const existing = await Access.findOne({ planId: invite.planId, userId });
    if (!existing) {
      await Access.create({ planId: invite.planId, userId, email: user.email });
      console.log(`[access] userId=${userId} joined planId=${invite.planId}`);
    } else {
      console.log(`[access] userId=${userId} already has access to planId=${invite.planId}`);
    }
    inviteTokens.delete(token);
    res.json({ planId: invite.planId });
  } catch (err) {
    console.error("[access] POST /join error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/access/invites/:planId – get pending invites for a plan
router.get("/invites/:planId", async (req: AuthRequest, res: Response): Promise<void> => {
  const { planId } = req.params;
  const pending: any[] = [];
  inviteTokens.forEach((value, token) => {
    if (value.planId === planId && value.expiresAt > Date.now()) {
      pending.push({ _id: token, email: value.email, planId: value.planId, expiresAt: value.expiresAt });
    }
  });
  res.json(pending);
});

// DELETE /api/access/invites/:inviteId – revoke a pending invite
router.delete("/invites/:inviteId", async (req: AuthRequest, res: Response): Promise<void> => {
  inviteTokens.delete(req.params.inviteId);
  res.json({ success: true });
});

// GET /api/access/:planId – get access records
router.get("/:planId", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const records = await Access.find({ planId: req.params.planId });
    console.log(`[access] GET /${req.params.planId} found ${records.length} records`);
    const userIds = records.map((r) => r.userId);
    const users = await User.find({ _id: { $in: userIds } }).select("-password");

    const result = records.map((r) => {
      const u = users.find((u) => (u._id as any).toString() === r.userId);
      return { id: r._id, planId: r.planId, userId: r.userId, email: r.email, firstName: u?.firstName, lastName: u?.lastName };
    });
    res.json(result);
  } catch (err) {
    console.error("[access] GET /:planId error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/access/:planId/:userId
router.delete("/:planId/:userId", async (req: AuthRequest, res: Response): Promise<void> => {
  console.log(`[access] DELETE planId=${req.params.planId} userId=${req.params.userId}`);
  try {
    await Access.findOneAndDelete({ planId: req.params.planId, userId: req.params.userId });
    console.log(`[access] revoked access`);
    res.json({ success: true });
  } catch (err) {
    console.error("[access] DELETE error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
