import { api } from "./api.js";

let chartsInstance = {
  categoryChart: null,
  trendChart: null,
};

let currentPeriod = "monthly";

export async function renderDashboard(container) {
  const month = new Date().toISOString().slice(0, 7);
  const { spendByCategory, budgets } = await api(`/dashboard?month=${month}`);

  const spentMap = {};
  spendByCategory.forEach((s) => (spentMap[s._id] = s.spent));

  const totalSpent = spendByCategory.reduce((sum, s) => sum + s.spent, 0);
  const totalBudget = budgets.reduce((sum, b) => sum + b.budgetAmount, 0);
  const remaining = totalBudget - totalSpent;

  const rows = budgets
    .map((b) => {
      const spent = spentMap[b.category] || 0;
      const pct = b.budgetAmount
        ? Math.min((spent / b.budgetAmount) * 100, 100)
        : 0;
      const state = spent > b.budgetAmount ? "over" : "under";
      return `
        <div class="bar-row">
          <div class="bar-label">
            <span>${b.category}</span>
            <span class="muted">$${spent.toFixed(0)} / $${b.budgetAmount.toFixed(0)}</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill ${state}" style="width:${pct.toFixed(0)}%"></div>
          </div>
        </div>`;
    })
    .join("");

  container.innerHTML = `
    <h2>Dashboard ${month}</h2>
    <section id="insights" class="insights">
      <div class="insights-head">
        <span class="ai-dot"></span> AI insights
      </div>
      <div id="insight-cards" class="insight-cards">
        <div class="insight-skeleton">Analyzing your spending…</div>
      </div>
    </section>
    <div class="metric-grid">
      <div class="metric"><div class="metric-label">Spent</div><div class="metric-val">$${totalSpent.toLocaleString('en-US')}</div></div>
      <div class="metric"><div class="metric-label">Budget</div><div class="metric-val">$${totalBudget.toLocaleString('en-US')}</div></div>
      <div class="metric"><div class="metric-label">Remaining</div><div class="metric-val ${remaining < 0 ? "neg" : "pos"}">$${remaining.toLocaleString('en-US')}</div></div>
    </div>
    <div id="bars">${rows || '<p class="muted">No budgets set yet. Add some on the Budgets page.</p>'}</div>

    <!-- Analytics Section -->
    <section class="analytics-section" style="margin-top: 40px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <h3>📊 Analytics & Insights</h3>
        <div class="period-buttons" style="display: flex; gap: 10px;">
          <button class="period-btn active" data-period="daily" style="padding: 8px 16px; border: 1px solid #ddd; background: white; border-radius: 4px; cursor: pointer;">Daily</button>
          <button class="period-btn" data-period="weekly" style="padding: 8px 16px; border: 1px solid #ddd; background: white; border-radius: 4px; cursor: pointer;">Weekly</button>
          <button class="period-btn" data-period="monthly" style="padding: 8px 16px; border: 1px solid #ddd; background: white; border-radius: 4px; cursor: pointer;">Monthly</button>
          <button class="period-btn" data-period="yearly" style="padding: 8px 16px; border: 1px solid #ddd; background: white; border-radius: 4px; cursor: pointer;">Yearly</button>
        </div>
      </div>

      <!-- Summary Cards -->
      <div class="summary-section" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-bottom: 30px;">
        <div class="summary-card" style="background: #f8f9fa; padding: 15px; border-radius: 8px; border-left: 4px solid #185fa5;">
          <div class="summary-label" style="font-size: 12px; color: #666; margin-bottom: 8px;">Total Spending</div>
          <div class="summary-value" id="total-spending" style="font-size: 24px; font-weight: bold; color: #185fa5;">$0.00</div>
        </div>
        <div class="summary-card" style="background: #f8f9fa; padding: 15px; border-radius: 8px; border-left: 4px solid #2a9d5c;">
          <div class="summary-label" style="font-size: 12px; color: #666; margin-bottom: 8px;">Transactions</div>
          <div class="summary-value" id="transaction-count" style="font-size: 24px; font-weight: bold; color: #2a9d5c;">0</div>
        </div>
        <div class="summary-card" style="background: #f8f9fa; padding: 15px; border-radius: 8px; border-left: 4px solid #f59e0b;">
          <div class="summary-label" style="font-size: 12px; color: #666; margin-bottom: 8px;">Average</div>
          <div class="summary-value" id="average-spending" style="font-size: 24px; font-weight: bold; color: #f59e0b;">$0.00</div>
        </div>
        <div class="summary-card" style="background: #f8f9fa; padding: 15px; border-radius: 8px; border-left: 4px solid #d64545;">
          <div class="summary-label" style="font-size: 12px; color: #666; margin-bottom: 8px;">Highest</div>
          <div class="summary-value" id="max-spending" style="font-size: 24px; font-weight: bold; color: #d64545;">$0.00</div>
        </div>
      </div>

      <!-- Charts Grid -->
      <div class="charts-container" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 30px; margin-bottom: 30px;">
        <div class="chart-wrapper" style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
          <h4 style="margin: 0 0 15px 0; color: #333;">Spending by Category</h4>
          <div class="chart-frame" style="position: relative; height: 300px;">
            <canvas id="categoryChart"></canvas>
          </div>
        </div>

        <div class="chart-wrapper" style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
          <h4 style="margin: 0 0 15px 0; color: #333;">Spending Trend</h4>
          <div class="chart-frame" style="position: relative; height: 300px;">
            <canvas id="trendChart"></canvas>
          </div>
        </div>
      </div>

      <!-- Top Categories -->
      <div class="top-categories" style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); margin-bottom: 30px;">
        <h4 style="margin: 0 0 15px 0; color: #333;">Top Spending Categories</h4>
        <div id="top-categories-list" class="categories-list"></div>
      </div>

      <!-- Comparison -->
      <div class="comparison-section" style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
        <h4 style="margin: 0 0 15px 0; color: #333;">Period Comparison</h4>
        <div class="comparison-cards" id="comparison-cards" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px;"></div>
      </div>
    </section>`;

  // Load AI insights asynchronously
  loadInsights();

  // Load Chart.js library and analytics
  if (!window.Chart) {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/chart.js";
    script.onload = () => loadAnalyticsData("monthly");
    document.head.appendChild(script);
  } else {
    loadAnalyticsData("monthly");
  }

  // Period button listeners
  container.querySelectorAll(".period-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      container.querySelectorAll(".period-btn").forEach((b) => {
        b.style.background = "white";
        b.style.color = "black";
        b.classList.remove("active");
      });
      e.target.style.background = "#185fa5";
      e.target.style.color = "white";
      e.target.classList.add("active");
      currentPeriod = e.target.dataset.period;
      loadAnalyticsData(currentPeriod);
    });
  });

  // Set initial button style
  const activeBtn = container.querySelector(".period-btn.active");
  if (activeBtn) {
    activeBtn.style.background = "#185fa5";
    activeBtn.style.color = "white";
  }
}

async function loadInsights() {
  const target = document.getElementById("insight-cards");
  try {
    const insights = await api("/coach/insights");
    if (!insights.length) {
      target.innerHTML = '<div class="insight-skeleton">No insights yet.</div>';
      return;
    }
    const icon = { warning: "⚠️", positive: "✅", tip: "💡", info: "ℹ️" };
    target.innerHTML = insights
      .map(
        (i) => `
        <div class="insight-card ${i.type}">
          <span class="insight-icon">${icon[i.type] || "💡"}</span>
          <span>${i.text}</span>
        </div>`,
      )
      .join("");
  } catch {
    target.innerHTML =
      '<div class="insight-skeleton">Insights unavailable.</div>';
  }
}

async function loadAnalyticsData(period) {
  try {
    const summary = await api(`/analytics/summary/${period}`, "GET");
    updateSummary(summary);

    const categoryData = await api(`/analytics/category/${period}`, "GET");
    updateCategoryChart(categoryData);

    const trendData = await api(`/analytics/trend/${period}`, "GET");
    updateTrendChart(trendData, period);

    const topCategories = await api(
      `/analytics/top-categories/${period}?limit=5`,
      "GET",
    );
    updateTopCategories(topCategories);

    const comparison = await api(
      `/analytics/comparison/${period}/monthly`,
      "GET",
    );
    updateComparison(comparison);
  } catch (err) {
    console.error("Error loading analytics:", err);
  }
}

function updateSummary(summary) {
  const totalSpendingEl = document.getElementById("total-spending");
  const transactionCountEl = document.getElementById("transaction-count");
  const averageSpendingEl = document.getElementById("average-spending");
  const maxSpendingEl = document.getElementById("max-spending");

  if (totalSpendingEl)
    totalSpendingEl.textContent = `$${(summary.totalSpending || 0).toFixed(2)}`;
  if (transactionCountEl)
    transactionCountEl.textContent = summary.transactionCount || 0;
  if (averageSpendingEl)
    averageSpendingEl.textContent = `$${(summary.averageSpending || 0).toFixed(2)}`;
  if (maxSpendingEl)
    maxSpendingEl.textContent = `$${(summary.maxSpending || 0).toFixed(2)}`;
}

function updateCategoryChart(data) {
  const ctx = document.getElementById("categoryChart");
  if (!ctx) return;

  if (chartsInstance.categoryChart) {
    chartsInstance.categoryChart.destroy();
  }

  const colors = [
    "#185fa5",
    "#d64545",
    "#2a9d5c",
    "#f59e0b",
    "#8b5cf6",
    "#ec4899",
    "#14b8a6",
    "#f97316",
  ];

  chartsInstance.categoryChart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: data.map((item) => item._id || "Uncategorized"),
      datasets: [
        {
          data: data.map((item) => item.total),
          backgroundColor: colors.slice(0, data.length),
          borderColor: "#ffffff",
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            font: { size: 11 },
            padding: 12,
            usePointStyle: true,
          },
        },
      },
    },
  });
}

function updateTrendChart(data, period) {
  const ctx = document.getElementById("trendChart");
  if (!ctx) return;

  if (chartsInstance.trendChart) {
    chartsInstance.trendChart.destroy();
  }

  let labels = [];
  let values = [];

  if (period === "daily") {
    const hourlyData = {};
    data.forEach((item) => {
      const hour = item._id.hour || 0;
      hourlyData[hour] = (hourlyData[hour] || 0) + item.total;
    });
    for (let i = 0; i < 24; i++) {
      labels.push(`${String(i).padStart(2, "0")}:00`);
      values.push(hourlyData[i] || 0);
    }
  } else if (period === "weekly") {
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const dailyData = {};
    data.forEach((item) => {
      const day = item._id.day || 1;
      dailyData[day] = (dailyData[day] || 0) + item.total;
    });
    for (let i = 1; i <= 7; i++) {
      labels.push(dayNames[i - 1]);
      values.push(dailyData[i] || 0);
    }
  } else if (period === "monthly") {
    const dailyData = {};
    data.forEach((item) => {
      const day = item._id.day || 1;
      dailyData[day] = (dailyData[day] || 0) + item.total;
    });
    const daysInMonth = new Date().getDate();
    for (let i = 1; i <= Math.min(daysInMonth, 15); i++) {
      labels.push(`Day ${i}`);
      values.push(dailyData[i] || 0);
    }
  } else if (period === "yearly") {
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const monthlyData = {};
    data.forEach((item) => {
      const month = item._id.month || 1;
      monthlyData[month] = (monthlyData[month] || 0) + item.total;
    });
    for (let i = 1; i <= 12; i++) {
      labels.push(monthNames[i - 1]);
      values.push(monthlyData[i] || 0);
    }
  }

  chartsInstance.trendChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Spending",
          data: values,
          borderColor: "#185fa5",
          backgroundColor: "rgba(24, 95, 165, 0.1)",
          tension: 0.4,
          fill: true,
          pointBackgroundColor: "#185fa5",
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { font: { size: 11 } },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function (value) {
              return "$" + value.toFixed(0);
            },
          },
        },
      },
    },
  });
}

function updateTopCategories(data) {
  const container = document.getElementById("top-categories-list");
  if (!container) return;

  if (!data || data.length === 0) {
    container.innerHTML =
      '<p style="color: #999;">No spending data available</p>';
    return;
  }

  const maxValue = Math.max(...data.map((item) => item.total), 1);

  container.innerHTML = data
    .map((item) => {
      const percentage = ((item.total / maxValue) * 100).toFixed(0);
      return `
        <div class="category-item" style="margin-bottom: 15px; padding-bottom: 15px; border-bottom: 1px solid #eee;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <div>
              <div style="font-weight: 600; color: #333;">${item._id || "Uncategorized"}</div>
              <div style="font-size: 12px; color: #999;">${item.count} transaction${item.count !== 1 ? "s" : ""}</div>
            </div>
            <div style="font-weight: 700; color: #185fa5;">$${item.total.toFixed(2)}</div>
          </div>
          <div style="background: #f0f0f0; border-radius: 4px; height: 8px; overflow: hidden;">
            <div style="width: ${percentage}%; background: #185fa5; height: 100%; border-radius: 4px;"></div>
          </div>
        </div>
      `;
    })
    .join("");
}

function updateComparison(comparison) {
  const container = document.getElementById("comparison-cards");
  if (!container) return;

  const isIncrease = comparison.percentageChange > 0;

  container.innerHTML = `
    <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; border-left: 4px solid #185fa5;">
      <div style="font-size: 12px; color: #666; margin-bottom: 8px;">Current Period</div>
      <div style="font-size: 20px; font-weight: bold; color: #185fa5;">$${comparison.period1.toFixed(2)}</div>
    </div>
    <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; border-left: 4px solid #999;">
      <div style="font-size: 12px; color: #666; margin-bottom: 8px;">Previous Period</div>
      <div style="font-size: 20px; font-weight: bold; color: #666;">$${comparison.period2.toFixed(2)}</div>
    </div>
    <div style="background: ${isIncrease ? "#ffebee" : "#e8f5e9"}; padding: 15px; border-radius: 8px; border-left: 4px solid ${isIncrease ? "#d64545" : "#2a9d5c"};">
      <div style="font-size: 12px; color: #666; margin-bottom: 8px;">Change</div>
      <div style="font-size: 20px; font-weight: bold; color: ${isIncrease ? "#d64545" : "#2a9d5c"};">
        ${isIncrease ? "↑" : "↓"} ${Math.abs(comparison.percentageChange).toFixed(1)}%
      </div>
      <div style="font-size: 12px; color: #999;">$${Math.abs(comparison.difference).toFixed(2)}</div>
    </div>
  `;
}
