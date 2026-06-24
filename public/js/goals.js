import { api } from "./api.js";

export async function renderGoals(container) {
  container.innerHTML = `
    <h2>Savings goals</h2>
    <form id="goal-form" class="card">
      <label>Goal name<input type="text" name="name" required placeholder="Emergency fund" /></label>
      <div class="row">
        <label>Target amount<input type="number" step="1" name="targetAmount" required /></label>
        <label>Deadline<input type="date" name="deadline" required /></label>
      </div>
      <button type="submit">Create goal</button>
    </form>
    <div id="goal-list"></div>`;

  const form = document.getElementById("goal-form");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    await api("/goals", "POST", {
      name: data.get("name"),
      targetAmount: data.get("targetAmount"),
      deadline: data.get("deadline"),
    });
    form.reset();
    await loadList();
  });

  function eta(goal) {
    if (goal.currentAmount >= goal.targetAmount) return "Complete!";
    const months = Math.max(1, goal.contributions.length || 1);
    const rate = goal.currentAmount / months;
    if (rate <= 0) return "Add a contribution to estimate";
    const remaining = goal.targetAmount - goal.currentAmount;
    const monthsLeft = Math.ceil(remaining / rate);
    const d = new Date();
    d.setMonth(d.getMonth() + monthsLeft);
    return `est. complete ${d.toLocaleDateString("en-US", { month: "short", year: "numeric" })}`;
  }

  async function loadList() {
    const goals = await api("/goals");
    const list = document.getElementById("goal-list");
    list.innerHTML = goals
      .map((g) => {
        const pct = Math.min((g.currentAmount / g.targetAmount) * 100, 100);
        return `
        <div class="card goal-card" data-id="${g._id}">
          <div class="goal-head">
            <span class="goal-name">${g.name}</span>
            <span class="muted">$${g.currentAmount.toFixed(0)} / $${g.targetAmount.toFixed(0)}</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct.toFixed(0)}%"></div></div>
          <div class="goal-foot">
            <span class="muted">${pct.toFixed(0)}% · ${eta(g)}</span>
            <span class="goal-actions">
              <input type="number" class="contrib-input" placeholder="$" data-id="${g._id}" />
              <button class="link add-btn" data-id="${g._id}">add</button>
              <button class="link del-btn" data-id="${g._id}">delete</button>
            </span>
          </div>
        </div>`;
      })
      .join("");

    list.querySelectorAll(".add-btn").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const input = list.querySelector(
          `.contrib-input[data-id="${btn.dataset.id}"]`,
        );
        const amount = Number(input.value);
        if (!amount) return;
        await api(`/goals/${btn.dataset.id}/contribute`, "POST", { amount });
        await loadList();
      }),
    );
    list.querySelectorAll(".del-btn").forEach((btn) =>
      btn.addEventListener("click", async () => {
        await api(`/goals/${btn.dataset.id}`, "DELETE");
        await loadList();
      }),
    );
  }

  await loadList();
}
