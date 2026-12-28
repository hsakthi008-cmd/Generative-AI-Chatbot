const test = require("node:test");
const assert = require("node:assert");
const app = require("../server");

let server;
let base;

test.before(async () => {
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

test("GET / serves the chat page", async () => {
  const res = await fetch(base);
  assert.strictEqual(res.status, 200);
  assert.match(await res.text(), /AERORA AI/);
});

test("health endpoint reports status", async () => {
  const res = await fetch(`${base}/health`);
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(data.status, "ok");
  assert.strictEqual(typeof data.aiConfigured, "boolean");
});

test("secrets and server code are not served", async () => {
  for (const file of ["/.env", "/server.js", "/package.json"]) {
    const res = await fetch(`${base}${file}`);
    assert.strictEqual(res.status, 404, file);
  }
});

test("empty message is rejected", async () => {
  const res = await fetch(`${base}/chat`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: " " })
  });
  assert.strictEqual(res.status, 400);
});

test("too long message is rejected", async () => {
  const res = await fetch(`${base}/chat`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: "a".repeat(4001) })
  });
  assert.strictEqual(res.status, 400);
});

test("predefined pattern gets an instant reply", async () => {
  const res = await fetch(`${base}/chat`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: "hi" })
  });
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(data.source, "faq");
  assert.match(data.reply, /Welcome/);
});

test("general questions get a response from the local AI", async () => {
  const originalFetch = global.fetch;
  let request;
  global.fetch = async (url, options) => {
    if (String(url) === "http://127.0.0.1:11434/api/chat") {
      request = JSON.parse(options.body);
      return new Response(JSON.stringify({ message: { content: "A full-stack developer works on both frontend and backend." } }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
    return originalFetch(url, options);
  };

  try {
    const res = await originalFetch(`${base}/chat`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: "What is full stack?" })
    });
    const data = await res.json();
    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.source, "ai");
    assert.match(data.reply, /frontend and backend/);
    assert.strictEqual(request.model, "qwen2.5:3b");
    assert.strictEqual(request.stream, false);
    assert.strictEqual(request.messages[0].role, "system");
  } finally {
    global.fetch = originalFetch;
  }
});
