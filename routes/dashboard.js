import express from "express";
import { getDB } from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const db = getDB();
  const month = req.query.month; // "2026-06"
  const userId = req.session.userId;

  const start = new Date(`${month}-01`);
  const end = new Date(start);
  end.setMonth(end.getMonth() + 1);

  const spendByCategory = await db
    .collection("transactions")
    .aggregate([
      { $match: { userId, type: "expense", date: { $gte: start, $lt: end } } },
      { $group: { _id: "$category", spent: { $sum: "$amount" } } },
    ])
    .toArray();

  const budgets = await db
    .collection("budgets")
    .find({ userId, month })
    .toArray();

  res.json({ spendByCategory, budgets });
});

export default router;
