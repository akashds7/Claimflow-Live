// Run with: node tests/handler.test.js  (uses a fake model, no key needed)
const assert = require("assert");
process.env.GEMINI_API_KEY = "test";
const { handler } = require("../netlify/functions/draft-claim.js");
const post = (b) => handler({ httpMethod: "POST", body: JSON.stringify(b) });
const desc = "Yesterday around 6:30pm a van hit the back of my car on Clementi Road. Nobody was hurt.";
const fake = (text, status = 200) => { global.fetch = async () => ({ ok: status === 200, status, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) }); };

(async () => {
  fake('```json\n{"location":{"value":"Clementi Road","confidence":"high","evidence":"Clementi Road"}}\n```');
  let r = await post({ description: desc, today: "2026-12-17" });
  assert.strictEqual(r.statusCode, 200);
  assert.strictEqual(JSON.parse(r.body).fields.location.confidence, "high");

  fake("not json at all");
  r = await post({ description: desc });
  assert.strictEqual(r.statusCode, 502);

  fake("{}", 429);
  r = await post({ description: desc });
  assert.strictEqual(r.statusCode, 429);

  r = await post({ description: "short" });
  assert.strictEqual(r.statusCode, 400);

  r = await post({ description: "x".repeat(1600) });
  assert.strictEqual(r.statusCode, 400);

  r = await handler({ httpMethod: "GET" });
  assert.strictEqual(r.statusCode, 405);
  console.log("All handler tests passed");
})();
