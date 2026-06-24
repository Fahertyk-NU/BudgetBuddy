import express from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();
router.use(requireAuth);

// READ profile
router.get("/", async (req, res) => {
  const db = getDB();
  const user = await db
    .collection("users")
    .findOne(
      { _id: new ObjectId(req.session.userId) },
      { projection: { passwordHash: 0 } },
    );
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
});

// UPDATE profile (monthly income + currency)
router.patch("/", async (req, res) => {
  const { monthlyIncome, currency } = req.body;
  const update = {};
  if (monthlyIncome !== undefined) update.monthlyIncome = Number(monthlyIncome);
  if (currency !== undefined) update.currency = currency;

  const db = getDB();
  await db
    .collection("users")
    .updateOne({ _id: new ObjectId(req.session.userId) }, { $set: update });
  res.json({ message: "Profile updated", ...update });
});

export default router;
