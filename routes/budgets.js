import express from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();
router.use(requireAuth);

router.post("/", async (req, res) => {
  const { month, category, budgetAmount } = req.body;
  const db = getDB();
  const result = await db.collection("budgets").insertOne({
    userId: req.session.userId,
    month,
    category,
    budgetAmount: Number(budgetAmount),
  });
  res.status(201).json({ _id: result.insertedId });
});

router.get("/", async (req, res) => {
  const db = getDB();
  const query = { userId: req.session.userId };
  if (req.query.month) query.month = req.query.month;
  const budgets = await db.collection("budgets").find(query).toArray();
  res.json(budgets);
});

router.put("/:id", async (req, res) => {
  const db = getDB();
  await db
    .collection("budgets")
    .updateOne(
      { _id: new ObjectId(req.params.id), userId: req.session.userId },
      { $set: { budgetAmount: Number(req.body.budgetAmount) } },
    );
  res.json({ message: "Updated" });
});

router.delete("/:id", async (req, res) => {
  const db = getDB();
  await db
    .collection("budgets")
    .deleteOne({
      _id: new ObjectId(req.params.id),
      userId: req.session.userId,
    });
  res.json({ message: "Deleted" });
});

export default router;
