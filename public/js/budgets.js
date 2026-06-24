import { api } from "./api.js";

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

export async function renderBudgets(container) {
  const month = new Date().toISOString().slice(0, 7);

  container.innerHTML = `
    <h2>Budgets ${month}</h2>
    <form id="budget-form" class="card">
      <div class="row">
        <label>Category
          <select name="category">
            ${CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join("")}
          </select>
        </label>
        <label>Monthly limit<input type="number" step="1" name="budgetAmount" required /></label>
      </div>
      <button type="submit">Set budget</button>
    </form>
    <ul id="budget-list" class="txn-list"></ul>`;

  const form = document.getElementById("budget-form");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    await api("/budgets", "POST", {
      month,
      category: data.get("category"),
      budgetAmount: data.get("budgetAmount"),
    });
    form.reset();
    await loadList();
  });

  async function loadList() {
    const budgets = await api(`/budgets?month=${month}`);
    const list = document.getElementById("budget-list");
    list.innerHTML = budgets
      .map(
        (b) => `
        <li data-id="${b._id}">
          <div class="txn-main"><span class="tag">${b.category}</span></div>
          <div class="txn-side">
            <span class="txn-amt">$${b.budgetAmount.toFixed(0)}</span>
            <button class="link del-btn" data-id="${b._id}">delete</button>
          </div>
        </li>`,
      )
      .join("");
    list.querySelectorAll(".del-btn").forEach((btn) =>
      btn.addEventListener("click", async () => {
        await api(`/budgets/${btn.dataset.id}`, "DELETE");
        await loadList();
      }),
    );
  }

  await loadList();
}
