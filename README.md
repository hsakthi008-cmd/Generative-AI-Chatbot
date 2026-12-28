# AERORA AI Chatbot

AI-powered website chatbot built for **CodeAlpha Cloud Computing, Task 4: Making a Chatbot**.

It combines a **retrieval-style layer** (predefined input patterns for instant answers) with a **generative model** (Google Gemini) for everything else.

## How it meets Task 4

| Requirement | Implementation |
|---|---|
| AI-powered chatbot (retrieval-based or generative) | Hybrid: predefined patterns first, Gemini generative model as fallback |
| Instant responses on websites | Common questions (greeting, services, pricing, contact, hours...) are answered instantly from `faq.js`, with an "⚡ Instant reply" tag |
| Train with predefined input patterns for commercial use | `faq.js` holds the business details and regex patterns. Edit them for any business. A system prompt keeps the AI on-brand |
| Integrate seamlessly with a website | One line embeds a floating chat widget on any site (see below). Demo: `/demo.html` |
| Optimize and test for accuracy and engagement | Conversation memory, quick-reply buttons, typing indicator, input validation, rate limiting, and automated tests (`npm test`) |

## Setup

Requires Node.js 22 or newer and [Ollama for Windows](https://ollama.com/download/windows).

```bash
npm install
ollama pull qwen2.5:3b
```

If `npm install` fails with a `spawn ... ENOENT` error on Windows, run `npm install --ignore-scripts` instead.

Ollama runs the AI model locally, so no API key or `.env` file is required. To use a different Ollama model or server address, copy `.env.example` to `.env` and edit:

```
OLLAMA_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen2.5:3b
```

Run:

```bash
npm start
```

Open **http://localhost:5000** (AERORA AI chat page) or **http://localhost:5000/demo.html** (chatbot embedded in a sample website).

## Embed on any website

Add this before `</body>`:

```html
<script src="http://localhost:5000/widget.js"></script>
```

Replace `localhost:5000` with the address where your server is deployed.

## Customize for a business

Edit `faq.js`:

- `BUSINESS`: name, website, email, WhatsApp, working hours
- `FAQ`: add entries with `patterns` (regular expressions) and a `reply`

## Test

```bash
npm test
```

Tests cover the pattern matching, input validation, instant replies, and that `.env` and server code are never served publicly.

## Project structure

```
server.js        Express backend (/chat API, static files, rate limit)
faq.js           Predefined patterns and business details
public/          Frontend: index.html, style.css, script.js, widget.js, demo.html
test/            Automated tests
.env.example     Environment variable template
```

## Security note

Never commit your real `.env` file. It is listed in `.gitignore`.


## AERORA AI design

The interface uses a clean sky-blue and pure-white glassmorphism theme, responsive layout, conversation history, dark/light theme control, copy/regenerate actions, and an embeddable website widget.

## API key safety

Keep your real Gemini API key only in your local `.env` file. Never paste it into frontend JavaScript, commit it to GitHub, or share it in screenshots. The `.env` file is intentionally not included in this ZIP; copy `.env.example` to `.env` and add your key locally.
