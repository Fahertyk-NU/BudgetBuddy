import { connectDB } from "../db/connection.js";
import bcrypt from "bcryptjs";

const CATEGORIES = [
  ["Food", "Groceries"],
  ["Food", "Restaurants"],
  ["Transport", "Transit"],
  ["Transport", "Rideshare"],
  ["Rent", "Monthly rent"],
  ["Entertainment", "Streaming"],
  ["Entertainment", "Movies"],
  ["Healthcare", "Pharmacy"],
  ["Utilities", "Electricity"],
  ["Shopping", "Clothes"],
  ["Shopping", "Electronics"],
  ["Other", "Misc"],
];
const DESCRIPTIONS = [
  "Whole Foods",
  "Chipotle",
  "MBTA pass",
  "Uber ride",
  "Apartment rent",
  "Netflix",
  "AMC tickets",
  "CVS",
  "Electric bill",
  "H&M",
  "Best Buy",
  "ATM",
];

function randomDate() {
  const start = new Date("2026-01-01").getTime();
  const end = new Date("2026-06-30").getTime();
  return new Date(start + Math.random() * (end - start));
}

async function seed() {
  const db = await connectDB();

  await db.collection("users").deleteMany({});
  await db.collection("transactions").deleteMany({});

  const passwordHash = await bcrypt.hash("demo1234", 10);
  const user = await db.collection("users").insertOne({
    email: "james@northeastern.edu",
    passwordHash,
    monthlyIncome: 2400,
    currency: "USD",
    createdAt: new Date(),
  });
  const userId = user.insertedId.toString();

  const txns = [];
  for (let i = 0; i < 1200; i++) {
    const idx = Math.floor(Math.random() * CATEGORIES.length);
    const [category, subcategory] = CATEGORIES[idx];
    txns.push({
      userId,
      amount: Math.round((Math.random() * 200 + 5) * 100) / 100,
      date: randomDate(),
      description: DESCRIPTIONS[idx],
      type: "expense",
      category,
      subcategory,
      confidence: "Seed",
      createdAt: new Date(),
    });
  }
  await db.collection("transactions").insertMany(txns);

  const count = await db.collection("transactions").countDocuments();
  console.log(
    `Seeded ${count} transactions. Login: james@northeastern.edu / demo1234`,
  );
  process.exit(0);
}

seed();
