import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { askCoach, generateInsights } from "../services/coach.js";

const router = express.Router();
router.use(requireAuth);

// Conversational advisor
router.post("/chat", async (req, res) => {
  const { question, history = [] } = req.body;
  if (!question) return res.status(400).json({ error: "Question required" });
  try {
    const result = await askCoach(req.session.userId, question, history);
    res.json(result);
  } catch (err) {
    console.error("Coach chat failed:", err.message);
    res.status(500).json({ error: "Coach is unavailable right now." });
  }
});

// Proactive insights
router.get("/insights", async (req, res) => {
  const insights = await generateInsights(req.session.userId);
  res.json(insights);
});

export default router;
