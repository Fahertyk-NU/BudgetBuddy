import Groq from "groq-sdk";
import dotenv from "dotenv";

dotenv.config();

// eslint-disable-next-line no-undef
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const CATEGORIES = [
  "Food",
  "Rent",
  "Transport",
  "Entertainment",
  "Healthcare",
  "Utilities",
  "Shopping",
  "Other",
];

export async function categorizeTransaction(description, amount) {
  try {
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      temperature: 0.1,
      max_tokens: 150,
      messages: [
        {
          role: "system",
          content:
            "You are a finance categorization assistant. Respond with " +
            "valid JSON only, no markdown. Categories: " +
            CATEGORIES.join(", ") +
            ".",
        },
        {
          role: "user",
          content:
            `Categorize this transaction: "${description}" ($${amount}). ` +
            `Return JSON: { "category": "...", "subcategory": "...", "confidence": "High|Medium|Low" }`,
        },
      ],
    });

    const raw = completion.choices[0].message.content.trim();
    const clean = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);

    if (!CATEGORIES.includes(parsed.category)) parsed.category = "Other";
    return parsed;
  } catch (err) {
    console.error("Groq categorization failed:", err.message);
    return {
      category: "Other",
      subcategory: "Uncategorized",
      confidence: "Low",
    };
  }
}
