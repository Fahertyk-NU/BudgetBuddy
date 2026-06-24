import express from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();
router.use(requireAuth);

router.post("/", async (req, res) => {
  const { name, targetAmount, deadline } = req.body;
  const db = getDB();
  const result = await db.collection("goals").insertOne({
    userId: req.session.userId,
    name,
    targetAmount: Number(targetAmount),
    currentAmount: 0,
    deadline: new Date(deadline),
    contributions: [],
  });
  res.status(201).json({ _id: result.insertedId });
});

router.get("/", async (req, res) => {
  const db = getDB();
  const goals = await db
    .collection("goals")
    .find({ userId: req.session.userId })
    .toArray();
  res.json(goals);
});

router.post("/:id/contribute", async (req, res) => {
  const db = getDB();
  const amount = Number(req.body.amount);
  await db.collection("goals").updateOne(
    { _id: new ObjectId(req.params.id), userId: req.session.userId },
    {
      $inc: { currentAmount: amount },
      $push: { contributions: { amount, date: new Date() } },
    },
  );
  res.json({ message: "Contribution added" });
});

router.delete("/:id", async (req, res) => {
  const db = getDB();
  await db
    .collection("goals")
    .deleteOne({
      _id: new ObjectId(req.params.id),
      userId: req.session.userId,
    });
  res.json({ message: "Deleted" });
});

export default router;
