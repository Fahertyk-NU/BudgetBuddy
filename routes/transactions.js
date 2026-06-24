import express from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";
import { categorizeTransaction } from "../services/groq.js";

const router = express.Router();
router.use(requireAuth);

// CREATE — with AI auto-categorization
router.post("/", async (req, res) => {
  const { amount, date, description, type = "expense", category } = req.body;
  const db = getDB();

  let tags = { category, subcategory: "", confidence: "Manual" };
  if (!category) {
    tags = await categorizeTransaction(description, amount);
  }

  const doc = {
    userId: req.session.userId,
    amount: Number(amount),
    date: new Date(date),
    description,
    type,
    ...tags,
    createdAt: new Date(),
  };
  const result = await db.collection("transactions").insertOne(doc);
  res.status(201).json({ _id: result.insertedId, ...doc });
});

// READ
router.get("/", async (req, res) => {
  const db = getDB();
  const txns = await db
    .collection("transactions")
    .find({ userId: req.session.userId })
    .sort({ date: -1 })
    .toArray();
  res.json(txns);
});

// UPDATE
router.put("/:id", async (req, res) => {
  const db = getDB();
  const { amount, date, description, category, subcategory } = req.body;
  await db
    .collection("transactions")
    .updateOne(
      { _id: new ObjectId(req.params.id), userId: req.session.userId },
      {
        $set: {
          amount: Number(amount),
          date: new Date(date),
          description,
          category,
          subcategory,
        },
      },
    );
  res.json({ message: "Updated" });
});

// DELETE
router.delete("/:id", async (req, res) => {
  const db = getDB();
  await db
    .collection("transactions")
    .deleteOne({
      _id: new ObjectId(req.params.id),
      userId: req.session.userId,
    });
  res.json({ message: "Deleted" });
});

export default router;
