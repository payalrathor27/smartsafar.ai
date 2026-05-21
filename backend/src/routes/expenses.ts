import { Router, Response } from "express";
import Expense from "../models/Expense";
import { protect, AuthRequest } from "../middleware/auth";

const router = Router();
router.use(protect);

// GET /api/expenses/:planId
router.get("/:planId", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log(`[expenses] GET planId=${req.params.planId}`);
    const expenses = await Expense.find({ planId: req.params.planId }).sort({ createdAt: -1 });
    console.log(`[expenses] found ${expenses.length} expenses`);
    res.json(expenses);
  } catch (err) {
    console.error("[expenses] GET error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/expenses
router.post("/", async (req: AuthRequest, res: Response): Promise<void> => {
  const { planId, amount, purpose, category, date } = req.body;
  const userId = req.userId!;
  console.log(`[expenses] POST create userId=${userId} planId=${planId} amount=${amount}`);
  try {
    const expense = await Expense.create({ planId, userId, amount, purpose, category, date });
    console.log(`[expenses] created ${expense._id}`);
    res.status(201).json(expense);
  } catch (err) {
    console.error("[expenses] POST error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// PUT /api/expenses/:id
router.put("/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  const { amount, purpose, category, date, userId: targetUserId } = req.body;
  console.log(`[expenses] PUT id=${req.params.id}`);
  try {
    const expense = await Expense.findByIdAndUpdate(
      req.params.id,
      { amount, purpose, category, date, userId: targetUserId },
      { new: true }
    );
    if (!expense) { console.warn(`[expenses] PUT ${req.params.id} not found`); res.status(404).json({ message: "Expense not found" }); return; }
    console.log(`[expenses] updated ${req.params.id}`);
    res.json(expense);
  } catch (err) {
    console.error("[expenses] PUT error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/expenses/bulk  ← must be before /:id
router.delete("/bulk", async (req: AuthRequest, res: Response): Promise<void> => {
  const { ids } = req.body;
  console.log(`[expenses] DELETE /bulk count=${ids?.length}`);
  try {
    await Expense.deleteMany({ _id: { $in: ids } });
    console.log(`[expenses] bulk deleted ${ids?.length} expenses`);
    res.json({ success: true });
  } catch (err) {
    console.error("[expenses] DELETE /bulk error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/expenses/:id
router.delete("/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  console.log(`[expenses] DELETE id=${req.params.id}`);
  try {
    await Expense.findByIdAndDelete(req.params.id);
    console.log(`[expenses] deleted ${req.params.id}`);
    res.json({ success: true });
  } catch (err) {
    console.error("[expenses] DELETE error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/expenses/ – delete multiple (legacy)
router.delete("/", async (req: AuthRequest, res: Response): Promise<void> => {
  const { ids } = req.body;
  console.log(`[expenses] DELETE / legacy count=${ids?.length}`);
  try {
    await Expense.deleteMany({ _id: { $in: ids } });
    res.json({ success: true });
  } catch (err) {
    console.error("[expenses] DELETE / error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
