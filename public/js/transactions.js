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

export async function renderTransactions(container) {
  container.innerHTML = `
    <h2>Transactions</h2>
    <form id="txn-form" class="card">
      <div class="row">
        <label>Amount<input type="number" step="0.01" name="amount" required /></label>
        <label>Date<input type="date" name="date" required /></label>
      </div>
      <label>Description
        <input type="text" name="description" required placeholder="e.g. Whole Foods groceries" />
      </label>
      <div id="tag-preview" class="tag-preview hidden">
        Auto-tagged: <span id="tag-value" class="tag"></span>
        <button type="button" id="override-btn" class="link">change</button>
      </div>
      <div id="override-box" class="hidden">
        <label>Category
          <select name="category">
            ${CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join("")}
          </select>
        </label>
      </div>
      <button type="submit">Save transaction</button>
    </form>
    <ul id="txn-list" class="txn-list"></ul>`;

  const form = document.getElementById("txn-form");
  const overrideBtn = document.getElementById("override-btn");
  const overrideBox = document.getElementById("override-box");

  overrideBtn.addEventListener("click", () =>
    overrideBox.classList.toggle("hidden"),
  );

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const body = {
      amount: data.get("amount"),
      date: data.get("date"),
      description: data.get("description"),
    };
    const manual = data.get("category");
    if (!overrideBox.classList.contains("hidden") && manual)
      body.category = manual;

    const created = await api("/transactions", "POST", body);
    showTag(created.category, created.subcategory);
    form.reset();
    await loadList();
  });

  function showTag(category, subcategory) {
    const preview = document.getElementById("tag-preview");
    const value = document.getElementById("tag-value");
    value.textContent = subcategory ? `${category} › ${subcategory}` : category;
    preview.classList.remove("hidden");
  }

  async function loadList() {
    const txns = await api("/transactions");
    const list = document.getElementById("txn-list");
    list.innerHTML = txns
      .map(
        (t) => `
        <li data-id="${t._id}">
          <div class="txn-main">
            <span class="txn-desc">${t.description}</span>
            <span class="tag">${t.category}</span>
          </div>
          <div class="txn-side">
            <span class="txn-amt">$${Number(t.amount).toFixed(2)}</span>
            <button class="link del-btn" data-id="${t._id}">delete</button>
          </div>
        </li>`,
      )
      .join("");

    list.querySelectorAll(".del-btn").forEach((btn) =>
      btn.addEventListener("click", async () => {
        await api(`/transactions/${btn.dataset.id}`, "DELETE");
        await loadList();
      }),
    );
  }

  await loadList();
}
