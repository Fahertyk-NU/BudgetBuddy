import express from "express";
import session from "express-session";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

import { connectDB, getDB } from "./db/connection.js";
import authRoutes from "./routes/auth.js";
import transactionRoutes from "./routes/transactions.js";
import profileRoutes from "./routes/profile.js";
import budgetRoutes from "./routes/budgets.js";
import goalRoutes from "./routes/goals.js";
import dashboardRoutes from "./routes/dashboard.js";
import coachRoutes from "./routes/coach.js";
import analyticsRoutes from "./routes/analytics.js";

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
  }),
);
app.use(express.static(join(__dirname, "public")));

// Health check — pings MongoDB so a scheduled uptime ping keeps both
// the Render service warm AND the Atlas free cluster from auto-pausing.
app.get("/health", async (req, res) => {
  try {
    await getDB().command({ ping: 1 });
    res.json({ status: "ok", time: new Date().toISOString() });
  } catch {
    res.status(500).json({ status: "db_down" });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/budgets", budgetRoutes);
app.use("/api/goals", goalRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/coach", coachRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/analytics", analyticsRoutes);

async function start() {
  await connectDB();
  app.listen(PORT, () => console.log(`BudgetBuddy running on port ${PORT}`));
}

start();
