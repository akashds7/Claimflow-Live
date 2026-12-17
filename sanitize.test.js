// Run with: node tests/sanitize.test.js
const assert = require("assert");
const { sanitize, FIELD_KEYS } = require("../netlify/functions/draft-claim.js");

const text = "Yesterday around 6:30pm my car was hit on Clementi Road. Nobody was hurt.";

// 1. A real quote keeps its confidence; a made-up quote is downgraded.
let out = sanitize({
  location: { value: "Clementi Road", confidence: "high", evidence: "on Clementi Road" },
  incident_time: { value: "18:30", confidence: "high", evidence: "at exactly 6:30pm sharp" },
}, text);
assert.strictEqual(out.location.confidence, "high");
assert.strictEqual(out.incident_time.confidence, "low");
assert.strictEqual(out.incident_time.evidence, null);

// 2. Yes/No values are normalised, bad ones dropped.
out = sanitize({ injuries: { value: "NO", confidence: "high", evidence: "Nobody was hurt" },
                 drivable: { value: "maybe", confidence: "high", evidence: "x" } }, text);
assert.strictEqual(out.injuries.value, "No");
assert.strictEqual(out.drivable.value, null);

// 3. Missing keys and junk input never crash and always return every field.
for (const junk of [null, "text", 5, [], {}]) {
  const o = sanitize(junk, text);
  assert.deepStrictEqual(Object.keys(o), FIELD_KEYS);
  assert.strictEqual(o.location.value, null);
}

// 4. Null value always means low confidence and no evidence.
out = sanitize({ police_report: { value: null, confidence: "high", evidence: "Nobody" } }, text);
assert.strictEqual(out.police_report.confidence, "low");
assert.strictEqual(out.police_report.evidence, null);

console.log("All sanitize tests passed");
