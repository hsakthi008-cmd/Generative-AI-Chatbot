require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const { findAnswer } = require("./faq");

const OLLAMA_URL = (process.env.OLLAMA_URL || "http://127.0.0.1:11434").replace(/\/+$/, "");
const MODEL = process.env.OLLAMA_MODEL || "qwen2.5:3b";
const MAX_MESSAGE_LENGTH = 4000;
const MAX_HISTORY_TURNS = 20;
const RATE_LIMIT_PER_MINUTE = 60;
const AI_REQUEST_TIMEOUT_MS = 90_000;

const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public"), { dotfiles: "deny" }));

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    aiConfigured: Boolean(MODEL),
    model: MODEL
  });
});

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Object.assign(new Error("AI request timed out"), { code: "AI_TIMEOUT" })), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

const hits = new Map();
function rateLimit(req, res, next) {
  const now = Date.now();
  const ip = req.ip || "unknown";
  const recent = (hits.get(ip) || []).filter((timestamp) => now - timestamp < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (recent.length > RATE_LIMIT_PER_MINUTE) {
    return res.status(429).json({ reply: "You are sending messages too quickly. Please wait a moment and try again." });
  }
  next();
}

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .filter((item) => item && ["user", "model"].includes(item.role) &&
      typeof item.text === "string" && item.text.trim())
    .slice(-MAX_HISTORY_TURNS)
    .map((item) => ({
      role: item.role === "model" ? "assistant" : "user",
      content: item.text.slice(0, 4000)
    }));
}

app.post("/chat", rateLimit, async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!message) return res.status(400).json({ reply: "Please enter a valid message." });
  if (message.length > MAX_MESSAGE_LENGTH) {
    return res.status(400).json({ reply: `Message is too long. Please keep it under ${MAX_MESSAGE_LENGTH} characters.` });
  }

  const faq = findAnswer(message);
  if (faq) return res.json({ reply: faq.reply, source: "faq" });

  try {
    const messages = [
      {
        role: "system",
        content:
          "You are AERORA AI, a helpful, accurate general-purpose AI assistant. " +
          "Answer clearly, support different topics, use concise headings and lists when useful, " +
          "and use code blocks for code. Do not claim to have access to private or real-time data " +
          "unless the user provides it or the tool supplies it."
      },
      ...sanitizeHistory(body.history),
      { role: "user", content: message }
    ];
    const response = await withTimeout(fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, messages, stream: false })
    }), AI_REQUEST_TIMEOUT_MS);

    if (response.status === 404) {
      return res.status(503).json({
        reply: `The local AI model is not installed. Run: ollama pull ${MODEL}`
      });
    }

    if (!response.ok) {
      const details = await response.text();
      throw Object.assign(new Error(`Ollama returned ${response.status}: ${details}`), { status: response.status });
    }

    const result = await response.json();
    const reply = result.message && result.message.content;
    if (typeof reply !== "string" || !reply.trim()) {
      throw new Error("Ollama returned an empty response");
    }

    res.json({
      reply,
      source: "ai"
    });
  } catch (error) {
    const offline = error.cause && error.cause.code === "ECONNREFUSED";
    const busy = error.code === "AI_TIMEOUT" || error.status === 429 || error.status >= 500;
    console.error("Ollama API error:", error.message);
    res.status(offline || busy ? 503 : 500).json({
      reply: offline
        ? "Ollama is not running. Start Ollama and try again."
        : busy
          ? "The local AI did not respond in time. Please try again."
          : "Local AI response failed. Check the server terminal for details."
    });
  }
});

const PORT = process.env.PORT || 5000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`AERORA AI server running at http://localhost:${PORT}`));
}

module.exports = app;
