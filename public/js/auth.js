import { api } from "./api.js";
import { navigate } from "./app.js";

export function renderAuth(container) {
  container.innerHTML = `
    <div class="auth-card card">
      <h2>BudgetBuddy</h2>
      <div class="tabs">
        <button id="tab-login" class="tab active">Log in</button>
        <button id="tab-register" class="tab">Register</button>
      </div>
      <form id="auth-form">
        <label>Email
          <input type="email" name="email" required placeholder="you@email.com" />
        </label>
        <label>Password
          <input type="password" name="password" required placeholder="••••••••" />
        </label>
        <p id="auth-error" class="error"></p>
        <button type="submit" id="submit-btn">Log in</button>
      </form>
    </div>`;

  let mode = "login";
  const form = document.getElementById("auth-form");
  const errorEl = document.getElementById("auth-error");
  const submitBtn = document.getElementById("submit-btn");
  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");

  function setMode(next) {
    mode = next;
    tabLogin.classList.toggle("active", mode === "login");
    tabRegister.classList.toggle("active", mode === "register");
    submitBtn.textContent = mode === "login" ? "Log in" : "Create account";
    errorEl.textContent = "";
  }
  tabLogin.addEventListener("click", () => setMode("login"));
  tabRegister.addEventListener("click", () => setMode("register"));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorEl.textContent = "";
    const data = new FormData(form);
    try {
      await api(`/auth/${mode === "login" ? "login" : "register"}`, "POST", {
        email: data.get("email"),
        password: data.get("password"),
      });
      navigate("/dashboard");
    } catch (err) {
      errorEl.textContent = err.message;
    }
  });
}
