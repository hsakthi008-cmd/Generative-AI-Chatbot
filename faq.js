const FAQ = [
  {
    id: "greeting",
    maxWords: 5,
    patterns: [/^(?:hi+|hello+|hey+|good (?:morning|afternoon|evening))[.!]?$/],
    reply: "Welcome! How can I help you today?"
  },
  {
    id: "thanks",
    maxWords: 6,
    patterns: [/^(?:thanks?(?: a lot)?|thank you|thx)[.!]?$/],
    reply: "You're welcome! What else would you like to explore?"
  },
  {
    id: "bye",
    maxWords: 5,
    patterns: [/^(?:bye|goodbye|see you)[.!]?$/],
    reply: "Goodbye! Have a great day."
  },
  {
    id: "identity",
    maxWords: 8,
    patterns: [/^(?:who are you|what are you|what is your name)[?.!]?$/],
    reply: "I'm AERORA AI, a general-purpose AI assistant. I can help with questions, learning, writing, programming, mathematics, and many other topics."
  },
  {
    id: "help",
    patterns: [/^(?:help|menu|options|what can you do|how can you help(?: me)?)[?.!]?$/],
    reply: "I can help with education, science, technology, programming, mathematics, history, geography, career guidance, business, creativity, and everyday questions."
  }
];

function normalize(text) {
  return String(text).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

function findAnswer(message) {
  const text = normalize(message);
  if (!text) return null;
  const wordCount = text.split(" ").length;
  for (const entry of FAQ) {
    if (entry.maxWords && wordCount > entry.maxWords) continue;
    if (entry.patterns.some((pattern) => pattern.test(text))) return { id: entry.id, reply: entry.reply };
  }
  return null;
}

module.exports = { FAQ, findAnswer, normalize };
