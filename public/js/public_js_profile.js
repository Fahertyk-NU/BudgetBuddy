import { api } from "./api.js";

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "CAD", "AUD"];

export async function renderProfile(container) {
  let profile = {};
  try {
    profile = await api("/profile");
  } catch {
    profile = { monthlyIncome: 0, currency: "USD" };
  }

  container.innerHTML = `
    <h2>Profile settings</h2>
    <form id="profile-form" class="card">
      <label>Email
        <input type="email" value="${profile.email || ""}" disabled />
      </label>
      <label>Monthly income
        <input type="number" name="monthlyIncome" step="1" min="0"
          value="${profile.monthlyIncome ?? 0}" required />
      </label>
      <label>Currency
        <select name="currency">
          ${CURRENCIES.map(
            (c) =>
              `<option value="${c}" ${c === profile.currency ? "selected" : ""}>${c}</option>`,
          ).join("")}
        </select>
      </label>
      <p id="profile-msg" class="muted"></p>
      <button type="submit">Save profile</button>
    </form>`;

  const form = document.getElementById("profile-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    await api("/profile", "PATCH", {
      monthlyIncome: data.get("monthlyIncome"),
      currency: data.get("currency"),
    });
    document.getElementById("profile-msg").textContent = "Saved!";
  });
}
