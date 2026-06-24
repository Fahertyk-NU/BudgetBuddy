import { renderAuth } from "./auth.js";
import { renderDashboard } from "./dashboard.js";
import { renderTransactions } from "./transactions.js";
import { renderBudgets } from "./budgets.js";
import { renderProfile } from "./public_js_profile.js";
import { renderGoals } from "./goals.js";
import { renderCoach } from "./coach.js";
import { api } from "./api.js";

const routes = {
  "/": renderAuth,
  "/dashboard": renderDashboard,
  "/transactions": renderTransactions,
  "/budgets": renderBudgets,
  "/goals": renderGoals,
  "/coach": renderCoach,
  "/profile": renderProfile,
};

export function navigate(path) {
  window.history.pushState({}, "", path);
  render();
}

function renderNav() {
  const nav = document.getElementById("navbar");
  const path = window.location.pathname;
  if (path === "/") {
    nav.innerHTML = `<span class="brand">BudgetBuddy</span>`;
    return;
  }
  const links = [
    ["/dashboard", "Dashboard"],
    ["/transactions", "Transactions"],
    ["/budgets", "Budgets"],
    ["/goals", "Goals"],
    ["/coach", "AI Coach"],
    ["/profile", "Profile"],
  ];
  nav.innerHTML = `
    <span class="brand">BudgetBuddy</span>
    <button class="menu-toggle" id="menu-toggle" aria-label="Toggle menu">
      <span></span>
      <span></span>
      <span></span>
    </button>
    <nav class="nav-links" id="nav-links">
      ${links
        .map(
          ([href, label]) =>
            `<a href="${href}" class="${path === href ? "active" : ""}" data-link>${label}</a>`,
        )
        .join("")}
      <button id="logout-btn">Log out</button>
    </nav>`;

  // Mobile menu toggle
  const menuToggle = document.getElementById("menu-toggle");
  const navLinks = document.getElementById("nav-links");

  if (menuToggle) {
    menuToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      menuToggle.classList.toggle("active");
      navLinks.classList.toggle("active");
    });
  }

  // Close menu when clicking outside
  document.addEventListener("click", (e) => {
    if (
      menuToggle &&
      navLinks &&
      !menuToggle.contains(e.target) &&
      !navLinks.contains(e.target)
    ) {
      menuToggle.classList.remove("active");
      navLinks.classList.remove("active");
    }
  });

  // Close menu when a link is clicked
  nav.querySelectorAll("[data-link]").forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      if (menuToggle) menuToggle.classList.remove("active");
      if (navLinks) navLinks.classList.remove("active");
      navigate(a.getAttribute("href"));
    });
  });

  const logout = document.getElementById("logout-btn");
  if (logout) {
    logout.addEventListener("click", async () => {
      if (menuToggle) menuToggle.classList.remove("active");
      if (navLinks) navLinks.classList.remove("active");
      await api("/auth/logout", "POST");
      navigate("/");
    });
  }
}

function render() {
  renderNav();
  const view = routes[window.location.pathname] || renderAuth;
  view(document.getElementById("app"));
}

window.addEventListener("popstate", render);
document.addEventListener("DOMContentLoaded", render);
