const test = require("node:test");
const assert = require("node:assert");
const { findAnswer } = require("../faq");

for (const [message, expected] of [
  ["hi", "greeting"],
  ["Hello!", "greeting"],
  ["good morning", "greeting"],
  ["thanks a lot", "thanks"],
  ["bye", "bye"],
  ["who are you?", "identity"],
  ["help", "help"]
]) {
  test(`"${message}" -> ${expected}`, () => {
    const result = findAnswer(message);
    assert.ok(result);
    assert.strictEqual(result.id, expected);
  });
}

test("general questions fall through to the AI", () => {
  assert.strictEqual(findAnswer("Explain how black holes form"), null);
  assert.strictEqual(findAnswer("hi, can you explain quantum computing to me please"), null);
  assert.strictEqual(findAnswer("how do I open a file in Python"), null);
});

test("empty input returns null", () => {
  assert.strictEqual(findAnswer("   "), null);
});
