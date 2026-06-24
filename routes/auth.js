import express from "express";
import bcrypt from "bcryptjs";
import { getDB } from "../db/connection.js";

const router = express.Router();

router.post("/register", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: "Email and password required" });

  const db = getDB();
  const existing = await db.collection("users").findOne({ email });
  if (existing)
    return res.status(409).json({ error: "Email already registered" });

  const passwordHash = await bcrypt.hash(password, 10);
  const result = await db.collection("users").insertOne({
    email,
    passwordHash,
    monthlyIncome: 0,
    currency: "USD",
    createdAt: new Date(),
  });

  req.session.userId = result.insertedId.toString();
  res.status(201).json({ message: "Registered", userId: result.insertedId });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const db = getDB();
  const user = await db.collection("users").findOne({ email });
  if (!user) return res.status(401).json({ error: "Invalid credentials" });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: "Invalid credentials" });

  req.session.userId = user._id.toString();
  res.json({ message: "Logged in", userId: user._id });
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => res.json({ message: "Logged out" }));
});

export default router;
