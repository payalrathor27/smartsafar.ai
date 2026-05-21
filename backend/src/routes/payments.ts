import { Router, Request, Response } from "express";
import crypto from "crypto";
import Payment from "../models/Payment";
import User from "../models/User";
import Razorpay from "razorpay";
import { protect, AuthRequest } from "../middleware/auth";

const router = Router();

const getRazorpay = () =>
  new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
  });

// POST /api/payments/create-order (protected)
router.post("/create-order", protect, async (req: AuthRequest, res: Response): Promise<void> => {
  const { amount, currency = "INR" } = req.body;
  try {
    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: amount * 100, // convert to paise
      currency,
      receipt: `receipt_${Date.now()}`,
    });
    res.json({ orderId: order.id, amount: order.amount, currency: order.currency });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create Razorpay order" });
  }
});

// POST /api/payments/verify – called from frontend after checkout success (protected)
router.post("/verify", protect, async (req: AuthRequest, res: Response): Promise<void> => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    res.status(400).json({ message: "Missing payment fields" });
    return;
  }

  // Verify signature: HMAC-SHA256 of "order_id|payment_id" with key_secret
  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (expected !== razorpay_signature) {
    res.status(400).json({ message: "Payment verification failed: invalid signature" });
    return;
  }

  try {
    const userId = req.user?._id;
    if (!userId) { res.status(401).json({ message: "Not authorized" }); return; }

    // Idempotent: only add credits if this payment hasn't been processed yet
    const existing = await Payment.findOne({ paymentId: razorpay_payment_id });
    if (!existing) {
      const user = await User.findById(userId);
      if (!user) { res.status(404).json({ message: "User not found" }); return; }

      await Payment.create({
        paymentId: razorpay_payment_id,
        email: user.email,
        phone: "",
        amount: 80,
        created_at: Date.now(),
        method: "razorpay",
        status: "captured",
        currency: "INR",
      });

      await User.findByIdAndUpdate(userId, { $inc: { credits: 5 } });
      console.log(`[payments] Added 5 credits to user ${user.email}`);
    }

    res.json({ success: true });
  } catch (err) {
    console.error("[payments] verify error:", err);
    res.status(500).json({ message: "Failed to process payment" });
  }
});

// POST /api/payments/webhook – Razorpay webhook (no auth)
router.post("/webhook", async (req: Request, res: Response): Promise<void> => {
  const signature = req.headers["x-razorpay-signature"] as string;
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!secret) {
    res.status(500).json({ message: "Webhook secret not configured" });
    return;
  }

  // Validate signature
  const rawBody = JSON.stringify(req.body);
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  if (signature !== expectedSig) {
    res.status(400).json({ message: "Invalid signature" });
    return;
  }

  const event = req.body;
  const eventType: string = event.event;

  try {
    if (eventType === "payment.authorized" || eventType === "payment.captured" || eventType === "payment.failed") {
      const payment = event.payload?.payment?.entity;
      if (!payment) { res.json({ received: true }); return; }

      const email = payment.notes?.email || payment.email || "";
      const phone = payment.notes?.phone || payment.contact || "";
      const status: "authorized" | "captured" | "failed" =
        eventType === "payment.authorized"
          ? "authorized"
          : eventType === "payment.captured"
          ? "captured"
          : "failed";

      const existing = await Payment.findOne({ paymentId: payment.id });
      if (!existing) {
        await Payment.create({
          paymentId: payment.id,
          email,
          phone,
          amount: payment.amount / 100,
          created_at: payment.created_at * 1000,
          method: payment.method,
          status,
          currency: payment.currency,
        });
      } else {
        await Payment.findOneAndUpdate({ paymentId: payment.id }, { status });
      }

      // Add credits if captured
      if (status === "captured") {
        const user = await User.findOne({ email });
        if (user) {
          // 5 credits per purchase (₹80 = 5 credits)
          await User.findByIdAndUpdate(user._id, { $inc: { credits: 5 } });
        }
      }
    }

    res.json({ received: true });
  } catch (err) {
    console.error("Webhook processing error:", err);
    res.status(500).json({ message: "Webhook processing failed" });
  }
});

export default router;
