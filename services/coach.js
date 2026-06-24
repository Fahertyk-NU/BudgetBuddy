import Groq from "groq-sdk";
import dotenv from "dotenv";
import { getDB } from "../db/connection.js";

dotenv.config();

// eslint-disable-next-line no-undef
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL = "llama-3.3-70b-versatile";

/**
 * Builds a compact, factual snapshot of a user's finances from MongoDB.
 * This grounding context is what makes the AI answer about THEIR data
 * instead of giving generic advice.
 */
export async function buildFinancialContext(userId) {
  const db = getDB();

  const now = new Date();
  const month = now.toISOString().slice(0, 7); // "2026-06"
  const monthStart = new Date(`${month}-01`);
  const nextMonth = new Date(monthStart);
  nextMonth.setMonth(nextMonth.getMonth() + 1);
  const lastMonthStart = new Date(monthStart);
  lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);

  // Spend by category — this month
  const thisMonth = await db
    .collection("transactions")
    .aggregate([
      {
        $match: {
          userId,
          type: "expense",
          date: { $gte: monthStart, $lt: nextMonth },
        },
      },
      { $group: { _id: "$category", spent: { $sum: "$amount" } } },
      { $sort: { spent: -1 } },
    ])
    .toArray();

  // Spend by category — last month (for trend comparison)
  const lastMonth = await db
    .collection("transactions")
    .aggregate([
      {
        $match: {
          userId,
          type: "expense",
          date: { $gte: lastMonthStart, $lt: monthStart },
        },
      },
      { $group: { _id: "$category", spent: { $sum: "$amount" } } },
    ])
    .toArray();

  const budgets = await db
    .collection("budgets")
    .find({ userId, month })
    .toArray();
  const goals = await db.collection("goals").find({ userId }).toArray();
  const user = await db.collection("users").findOne({});

  const lastMap = {};
  lastMonth.forEach((c) => (lastMap[c._id] = c.spent));

  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0,
  ).getDate();
  const monthProgress = Math.round((dayOfMonth / daysInMonth) * 100);

  const totalSpent = thisMonth.reduce((s, c) => s + c.spent, 0);

  return {
    month,
    monthProgress,
    income: user?.monthlyIncome || 0,
    totalSpent: Math.round(totalSpent),
    categories: thisMonth.map((c) => ({
      category: c._id,
      spent: Math.round(c.spent),
      lastMonth: Math.round(lastMap[c._id] || 0),
      budget: budgets.find((b) => b.category === c._id)?.budgetAmount || null,
    })),
    goals: goals.map((g) => ({
      name: g.name,
      saved: Math.round(g.currentAmount),
      target: Math.round(g.targetAmount),
      deadline: g.deadline,
    })),
  };
}

/** Conversational advisor — answers a question grounded in the user's data. */
export async function askCoach(userId, question, history = []) {
  const context = await buildFinancialContext(userId);

  const completion = await groq.chat.completions.create({
    model: MODEL,
    temperature: 0.4,
    max_tokens: 350,
    messages: [
      {
        role: "system",
        content:
          "You are BudgetBuddy's financial coach. Answer using ONLY the user's " +
          "real data provided as JSON. Be specific, cite actual numbers, and keep " +
          "answers under 4 sentences. If asked whether they can afford something, " +
          "reason from remaining budget and goals. Never invent numbers.\n\n" +
          "USER FINANCIAL DATA:\n" +
          JSON.stringify(context),
      },
      ...history,
      { role: "user", content: question },
    ],
  });

  return {
    answer: completion.choices[0].message.content.trim(),
    context,
  };
}

/** Proactive insights — auto-generated observations about spending patterns. */
export async function generateInsights(userId) {
  const context = await buildFinancialContext(userId);

  if (context.categories.length === 0) {
    return [
      { type: "info", text: "Add some transactions to unlock AI insights." },
    ];
  }

  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      temperature: 0.3,
      max_tokens: 400,
      messages: [
        {
          role: "system",
          content:
            "You are a financial insights engine. Given the user's data, return a " +
            "JSON array of 2-3 short, specific, actionable insights. Each item: " +
            '{ "type": "warning|positive|tip", "text": "..." }. ' +
            "Reference real numbers (overspend amounts, % changes vs last month, " +
            "budget pace vs month progress, goal projections). Respond with JSON only.",
        },
        { role: "user", content: JSON.stringify(context) },
      ],
    });

    const raw = completion.choices[0].message.content.trim();
    const clean = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);
    return Array.isArray(parsed) ? parsed.slice(0, 3) : [];
  } catch (err) {
    console.error("Insight generation failed:", err.message);
    return [{ type: "info", text: "Insights are temporarily unavailable." }];
  }
}
