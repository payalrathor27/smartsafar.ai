import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User";
import { protect, AuthRequest } from "../middleware/auth";

const router = Router();

const generateToken = (id: string): string => {
  const secret = process.env.JWT_SECRET!;
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  return jwt.sign({ id }, secret, { expiresIn } as jwt.SignOptions);
};

// POST /api/auth/register
router.post("/register", async (req: Request, res: Response): Promise<void> => {
  const { email, password, firstName, lastName } = req.body;

  if (!email || !password) {
    res.status(400).json({ message: "Email and password are required" });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ message: "Password must be at least 6 characters" });
    return;
  }

  console.log(`[auth] register attempt: ${email}`);
  try {
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      console.warn(`[auth] register failed - already exists: ${email}`);
      res.status(409).json({ message: "User already exists with this email" });
      return;
    }

    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({
      email: email.toLowerCase().trim(),
      password: hashed,
      firstName,
      lastName,
    });

    console.log(`[auth] registered new user: ${user.email} (${user._id})`);
    const token = generateToken((user._id as any).toString());
    res.status(201).json({
      token,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        credits: user.credits,
        freeCredits: user.freeCredits,
      },
    });
  } catch (err) {
    console.error("[auth] register error:", err);
    res.status(500).json({ message: "Server error during registration" });
  }
});

// POST /api/auth/login
router.post("/login", async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ message: "Email and password are required" });
    return;
  }

  console.log(`[auth] login attempt: ${email}`);
  try {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      console.warn(`[auth] login failed - user not found: ${email}`);
      res.status(401).json({ message: "Invalid email or password" });
      return;
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      console.warn(`[auth] login failed - wrong password: ${email}`);
      res.status(401).json({ message: "Invalid email or password" });
      return;
    }

    console.log(`[auth] login success: ${user.email} (${user._id})`);
    const token = generateToken((user._id as any).toString());
    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        credits: user.credits,
        freeCredits: user.freeCredits,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error during login" });
  }
});

// GET /api/auth/me
router.get("/me", protect, async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  res.json({
    id: user._id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    credits: user.credits,
    freeCredits: user.freeCredits,
  });
});

// PUT /api/auth/me
router.put("/me", protect, async (req: AuthRequest, res: Response): Promise<void> => {
  const { firstName, lastName } = req.body;
  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      { firstName, lastName },
      { new: true, select: "-password" }
    );
    if (!user) { res.status(404).json({ message: "User not found" }); return; }
    res.json({ id: user._id, email: user.email, firstName: user.firstName, lastName: user.lastName, credits: user.credits, freeCredits: user.freeCredits });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
