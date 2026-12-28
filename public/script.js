const $ = (selector) => document.querySelector(selector);
const messagesEl = $("#messages");
const welcomeEl = $("#welcome");
const input = $("#message-input");
const form = $("#chat-form");
const sendBtn = $("#send-btn");
const typingEl = $("#typing");
const historyEl = $("#history");
const sidebar = $("#sidebar");

const STORAGE_KEY = "aerora-chat-conversations";
const THEME_KEY = "aerora-theme";
const USER_NAME_KEY = "qyvera-user-name";
let conversations = loadJSON(STORAGE_KEY, []);
let activeId = null;

function getUserName() {
  return (localStorage.getItem(USER_NAME_KEY) || "You").trim().slice(0, 24) || "You";
}

function updateProfileName() {
  const name = getUserName();
  const profileName = $("#profile-name");
  const profileAvatar = $("#profile-avatar");
  if (profileName) profileName.textContent = name;
  if (profileAvatar) profileAvatar.textContent = name;
  return name;
}

function loadJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; }
}

function saveConversations() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
}

function activeConversation() {
  return conversations.find((conversation) => conversation.id === activeId);
}

function createConversation() {
  const conversation = { id: crypto.randomUUID(), title: "New chat", messages: [], updatedAt: Date.now() };
  conversations.unshift(conversation);
  activeId = conversation.id;
  saveConversations();
  renderHistory();
  renderMessages();
  input.focus();
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

function renderInline(value) {
  return escapeHtml(value)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

function renderMarkdown(text) {
  const codeParts = text.split(/```(\w*)\n?/);
  let html = "";
  for (let i = 0; i < codeParts.length; i++) {
    if (i % 2 === 1) continue;
    if (i % 2 === 0) {
      const isCode = i > 0 && codeParts[i - 2] !== undefined;
      if (isCode && i + 1 < codeParts.length) continue;
    }
  }
  text.replace(/```(\w*)\n([\s\S]*?)```/g, (match, language, code) => {
    const placeholder = `\u0000CODE${html.length}\u0000`;
    codeBlocks = codeBlocks || {};
    codeBlocks[placeholder] = `<div class="code-block"><div class="code-bar"><span>${escapeHtml(language || "code")}</span><button class="copy-code">Copy</button></div><pre><code>${escapeHtml(code.trim())}</code></pre></div>`;
    html += placeholder;
    return match;
  });
  let codeBlocks = {};
  html = "";
  let cursor = 0;
  text.replace(/```(\w*)\n([\s\S]*?)```/g, (match, language, code, offset) => {
    html += formatText(text.slice(cursor, offset));
    html += `<div class="code-block"><div class="code-bar"><span>${escapeHtml(language || "code")}</span><button class="copy-code">Copy</button></div><pre><code>${escapeHtml(code.trim())}</code></pre></div>`;
    cursor = offset + match.length;
    return match;
  });
  html += formatText(text.slice(cursor));
  return html;

  function formatText(segment) {
    return segment.split(/\n{2,}/).map((block) => {
      const lines = block.split("\n");
      if (lines.every((line) => /^[-*] /.test(line))) {
        return "<ul>" + lines.map((line) => `<li>${renderInline(line.replace(/^[-*] /, ""))}</li>`).join("") + "</ul>";
      }
      if (lines.every((line) => /^\d+\.\s/.test(line))) {
        return "<ol>" + lines.map((line) => `<li>${renderInline(line.replace(/^\d+\.\s/, ""))}</li>`).join("") + "</ol>";
      }
      if (/^#{1,3}\s/.test(lines[0])) return `<h3>${renderInline(lines.shift().replace(/^#{1,3}\s/, ""))}</h3>` + lines.map(renderInline).join("<br>");
      return `<p>${lines.map(renderInline).join("<br>")}</p>`;
    }).join("");
  }
}

function addMessage(role, text, source) {
  const conversation = activeConversation();
  if (!conversation) return;
  conversation.messages.push({ role, text, source });
  if (role === "user") conversation.title = text.slice(0, 36) || "New chat";
  conversation.updatedAt = Date.now();
  saveConversations();
  renderHistory();
  renderMessages();
}

function renderMessages() {
  const conversation = activeConversation();
  messagesEl.innerHTML = "";
  if (!conversation || conversation.messages.length === 0) {
    welcomeEl.hidden = false;
    return;
  }
  welcomeEl.hidden = true;
  conversation.messages.forEach((message) => {
    const row = document.createElement("div");
    row.className = `message ${message.role}`;
    const content = document.createElement("div");
    content.className = "message-content";
    content.innerHTML = message.role === "assistant" ? renderMarkdown(message.text) : escapeHtml(message.text).replace(/\n/g, "<br>");
    if (message.role === "assistant") {
      const avatar = document.createElement("div");
      avatar.className = "avatar";
      avatar.textContent = "AERORA";
      row.append(avatar, content);
    } else {
      row.append(content);
    }
    if (message.role === "assistant") {
      const actions = document.createElement("div");
      actions.className = "response-actions";
      actions.innerHTML = '<button class="copy-response">Copy</button><button class="regenerate">Regenerate</button>';
      content.append(actions);
    }
    messagesEl.append(row);
  });
  $("#chat-scroll").scrollTop = $("#chat-scroll").scrollHeight;
}

function renderHistory() {
  historyEl.innerHTML = "";
  conversations.forEach((conversation) => {
    const item = document.createElement("div");
    item.className = `history-item${conversation.id === activeId ? " active" : ""}`;
    const title = document.createElement("button");
    title.className = "history-title";
    title.textContent = conversation.title;
    title.addEventListener("click", () => { activeId = conversation.id; renderHistory(); renderMessages(); closeMobileSidebar(); });
    const remove = document.createElement("button");
    remove.className = "delete-history";
    remove.textContent = "×";
    remove.setAttribute("aria-label", "Delete conversation");
    remove.addEventListener("click", () => {
      conversations = conversations.filter((entry) => entry.id !== conversation.id);
      if (activeId === conversation.id) activeId = conversations[0]?.id || null;
      saveConversations();
      renderHistory();
      renderMessages();
    });
    item.append(title, remove);
    historyEl.append(item);
  });
}

async function sendMessage(text) {
  const message = text.trim();
  if (!message || sendBtn.disabled) return;
  if (!activeId) createConversation();
  addMessage("user", message);
  input.value = "";
  resizeInput();
  sendBtn.disabled = true;
  typingEl.hidden = false;
  const controller = new AbortController();
  const fetchTimeout = setTimeout(() => controller.abort(), 100_000);
  try {
    const conversation = activeConversation();
    const history = conversation.messages.slice(-20).map((entry) => ({ role: entry.role === "assistant" ? "model" : "user", text: entry.text }));
    const response = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history }),
      signal: controller.signal
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.reply || "Request failed.");
    addMessage("assistant", data.reply || "I couldn't generate a response.", data.source);
  } catch (error) {
    addMessage("assistant",
      error.name === "AbortError"
        ? "The request took too long. Please try again."
        : error instanceof TypeError
          ? "I can't reach the server. Please make sure it is running."
          : error.message);
  } finally {
    clearTimeout(fetchTimeout);
    sendBtn.disabled = false;
    typingEl.hidden = true;
    input.focus();
  }
}

function resizeInput() {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 180)}px`;
}

function closeMobileSidebar() {
  document.body.classList.remove("sidebar-open");
}

form.addEventListener("submit", (event) => { event.preventDefault(); sendMessage(input.value); });
input.addEventListener("input", resizeInput);
input.addEventListener("input", () => {
  form.classList.toggle("has-text", Boolean(input.value.trim()));
});
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

$("#new-chat").addEventListener("click", createConversation);
$("#clear-chat").addEventListener("click", () => {
  const conversation = activeConversation();
  if (!conversation) return;
  conversation.messages = [];
  conversation.title = "New chat";
  saveConversations();
  renderHistory();
  renderMessages();
});
$("#collapse-sidebar").addEventListener("click", () => document.body.classList.add("sidebar-collapsed"));
$("#expand-sidebar").addEventListener("click", () => document.body.classList.remove("sidebar-collapsed"));
$("#mobile-menu").addEventListener("click", () => document.body.classList.add("sidebar-open"));
$("#sidebar-overlay").addEventListener("click", closeMobileSidebar);

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
}
applyTheme(localStorage.getItem(THEME_KEY) || "dark");
$("#theme-toggle").addEventListener("click", () => applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));
document.querySelectorAll("[data-prompt]").forEach((button) => button.addEventListener("click", () => sendMessage(button.dataset.prompt)));

messagesEl.addEventListener("click", async (event) => {
  if (event.target.classList.contains("copy-response") || event.target.classList.contains("copy-code")) {
    const container = event.target.closest(".message-content") || event.target.closest(".code-block");
    const text = event.target.classList.contains("copy-code")
      ? event.target.closest(".code-block").querySelector("code").textContent
      : container.querySelector(".message-content, p, ul, ol, h3")?.textContent || container.textContent;
    await navigator.clipboard.writeText(text);
    event.target.textContent = "Copied";
  }
  if (event.target.classList.contains("regenerate")) {
    const conversation = activeConversation();
    const assistantIndex = conversation.messages.findLastIndex((entry) => entry.role === "assistant");
    if (assistantIndex >= 0) {
      const userIndex = conversation.messages.slice(0, assistantIndex).findLastIndex((entry) => entry.role === "user");
      if (userIndex < 0) return;
      const previousUser = conversation.messages[userIndex].text;
      conversation.messages.splice(userIndex);
      saveConversations();
      renderMessages();
      sendMessage(previousUser);
    }
  }
});

updateProfileName();
if (!conversations.length) createConversation();
else {
  activeId = conversations[0].id;
  renderHistory();
  renderMessages();
}
