import { api } from "./api.js";

const SUGGESTIONS = [
  "Where am I overspending this month?",
  "Can I afford a $200 purchase right now?",
  "How am I tracking toward my goals?",
  "What's my biggest spending category?",
];

export function renderCoach(container) {
  container.innerHTML = `
    <h2>AI Money Coach</h2>
    <div class="coach">
      <div id="chat-log" class="chat-log">
        <div class="msg coach-msg">
          Hi! I'm your money coach. Ask me anything about your spending,
          budgets, or savings goals — I'll answer using your real data.
        </div>
      </div>
      <div class="suggestions">
        ${SUGGESTIONS.map((s) => `<button class="chip" data-q="${s}">${s}</button>`).join("")}
      </div>
      <form id="chat-form" class="chat-form">
        <input type="text" id="chat-input" placeholder="Ask your money coach…" autocomplete="off" required />
        <button type="submit">Send</button>
      </form>
    </div>`;

  const log = document.getElementById("chat-log");
  const form = document.getElementById("chat-form");
  const input = document.getElementById("chat-input");
  const history = [];

  function addMessage(text, who) {
    const div = document.createElement("div");
    div.className = `msg ${who}-msg`;
    div.textContent = text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }

  async function send(question) {
    addMessage(question, "user");
    history.push({ role: "user", content: question });
    const thinking = addMessage("Thinking…", "coach");
    thinking.classList.add("thinking");

    try {
      const { answer } = await api("/coach/chat", "POST", {
        question,
        history,
      });
      thinking.classList.remove("thinking");
      thinking.textContent = answer;
      history.push({ role: "assistant", content: answer });
    } catch {
      thinking.classList.remove("thinking");
      thinking.textContent = "Sorry, I couldn't reach the coach right now.";
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    input.value = "";
    send(q);
  });

  container
    .querySelectorAll(".chip")
    .forEach((btn) => btn.addEventListener("click", () => send(btn.dataset.q)));
}
