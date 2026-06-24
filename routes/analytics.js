import express from "express";
import { getDB } from "../db/connection.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();
router.use(requireAuth);

// Helper function to get date range based on period
function getDateRange(period) {
  const now = new Date();
  const start = new Date();

  switch (period) {
    case "daily":
      start.setDate(now.getDate());
      start.setHours(0, 0, 0, 0);
      break;
    case "weekly":
      start.setDate(now.getDate() - now.getDay());
      start.setHours(0, 0, 0, 0);
      break;
    case "monthly":
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      break;
    case "yearly":
      start.setMonth(0);
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      break;
    default:
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
  }

  return { start, end: now };
}

// GET /analytics/summary/:period - Summary stats
router.get("/summary/:period", async (req, res) => {
  try {
    const { period } = req.params;
    const { start, end } = getDateRange(period);
    const db = getDB();

    const transactions = await db
      .collection("transactions")
      .find({
        userId: req.session.userId,
        date: { $gte: start, $lte: end },
        type: "expense",
      })
      .toArray();

    const totalSpending = transactions.reduce((sum, t) => sum + t.amount, 0);
    const transactionCount = transactions.length;
    const averageSpending =
      transactionCount > 0 ? totalSpending / transactionCount : 0;
    const maxSpending = Math.max(...transactions.map((t) => t.amount), 0);

    res.json({
      totalSpending,
      transactionCount,
      averageSpending,
      maxSpending,
    });
  } catch (err) {
    console.error("Error fetching summary:", err);
    res.status(500).json({ error: "Failed to fetch summary" });
  }
});

// GET /analytics/category/:period - Spending by category
router.get("/category/:period", async (req, res) => {
  try {
    const { period } = req.params;
    const { start, end } = getDateRange(period);
    const db = getDB();

    const categoryData = await db
      .collection("transactions")
      .aggregate([
        {
          $match: {
            userId: req.session.userId,
            date: { $gte: start, $lte: end },
            type: "expense",
          },
        },
        {
          $group: {
            _id: "$category",
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ])
      .toArray();

    res.json(categoryData);
  } catch (err) {
    console.error("Error fetching category data:", err);
    res.status(500).json({ error: "Failed to fetch category data" });
  }
});

// GET /analytics/trend/:period - Trend data
router.get("/trend/:period", async (req, res) => {
  try {
    const { period } = req.params;
    const { start, end } = getDateRange(period);
    const db = getDB();

    let groupStage = {};

    if (period === "daily") {
      groupStage = {
        $group: {
          _id: {
            hour: { $hour: "$date" },
          },
          total: { $sum: "$amount" },
        },
      };
    } else if (period === "weekly") {
      groupStage = {
        $group: {
          _id: {
            day: { $dayOfWeek: "$date" },
          },
          total: { $sum: "$amount" },
        },
      };
    } else if (period === "monthly") {
      groupStage = {
        $group: {
          _id: {
            day: { $dayOfMonth: "$date" },
          },
          total: { $sum: "$amount" },
        },
      };
    } else if (period === "yearly") {
      groupStage = {
        $group: {
          _id: {
            month: { $month: "$date" },
          },
          total: { $sum: "$amount" },
        },
      };
    }

    const trendData = await db
      .collection("transactions")
      .aggregate([
        {
          $match: {
            userId: req.session.userId,
            date: { $gte: start, $lte: end },
            type: "expense",
          },
        },
        groupStage,
        { $sort: { _id: 1 } },
      ])
      .toArray();

    res.json(trendData);
  } catch (err) {
    console.error("Error fetching trend data:", err);
    res.status(500).json({ error: "Failed to fetch trend data" });
  }
});

// GET /analytics/top-categories/:period - Top spending categories
router.get("/top-categories/:period", async (req, res) => {
  try {
    const { period } = req.params;
    const { start, end } = getDateRange(period);
    const limit = parseInt(req.query.limit) || 5;
    const db = getDB();

    const topCategories = await db
      .collection("transactions")
      .aggregate([
        {
          $match: {
            userId: req.session.userId,
            date: { $gte: start, $lte: end },
            type: "expense",
          },
        },
        {
          $group: {
            _id: "$category",
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
        { $limit: limit },
      ])
      .toArray();

    res.json(topCategories);
  } catch (err) {
    console.error("Error fetching top categories:", err);
    res.status(500).json({ error: "Failed to fetch top categories" });
  }
});

// GET /analytics/comparison/:period1/:period2 - Compare two periods
router.get("/comparison/:period/:compareTo", async (req, res) => {
  try {
    const { period, compareTo } = req.params;
    const { start: currentStart, end: currentEnd } = getDateRange(period);
    const { start: prevStart, end: prevEnd } = getDateRange(compareTo);

    const db = getDB();

    const currentPeriod = await db
      .collection("transactions")
      .aggregate([
        {
          $match: {
            userId: req.session.userId,
            date: { $gte: currentStart, $lte: currentEnd },
            type: "expense",
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" },
          },
        },
      ])
      .toArray();

    const previousPeriod = await db
      .collection("transactions")
      .aggregate([
        {
          $match: {
            userId: req.session.userId,
            date: { $gte: prevStart, $lte: prevEnd },
            type: "expense",
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" },
          },
        },
      ])
      .toArray();

    const period1 = currentPeriod[0]?.total || 0;
    const period2 = previousPeriod[0]?.total || 0;
    const difference = period1 - period2;
    const percentageChange = period2 > 0 ? (difference / period2) * 100 : 0;

    res.json({
      period1,
      period2,
      difference,
      percentageChange,
    });
  } catch (err) {
    console.error("Error fetching comparison:", err);
    res.status(500).json({ error: "Failed to fetch comparison" });
  }
});

export default router;
