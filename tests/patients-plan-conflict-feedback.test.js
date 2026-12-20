/* SPDX-License-Identifier: MIT */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../apps/nextcloud_patients/js/patients.js"), "utf8");
const start = source.indexOf(" async function req(");
const end = source.indexOf("\n function el(", start);
assert.ok(start >= 0 && end > start);

function fixture(status, json) {
  let fetches = 0;
  let reads = 0;
  const req = vm.runInNewContext(source.slice(start, end) + "\nreq", {
    api: "/fake",
    OC: { requestToken: "fixture" },
    async fetch() {
      fetches++;
      return {
        status, ok: status < 400,
        async json() { reads++; return json(); }
      };
    }
  });
  return { req, counts: () => [fetches, reads] };
}

const plans = { entry: { sourcePlans: [{ id: "fake-plan", revision: 4 }] } };

test("only a linked plan conflict gives actionable plan feedback", async () => {
  const h = fixture(409, () => ({ error: "Plan unavailable or changed" }));
  await assert.rejects(h.req("/fake-card/medical", "POST", plans), {
    message: "Konspekt zmienił się lub jest niedostępny. Sprawdź zalecenia i odłącz nieaktualne powiązania."
  });
  assert.deepEqual(h.counts(), [1, 1]);
});

for (const [label, json] of [
  ["a different conflict", () => ({error: "Revision conflict"})],
  ["an unreadable error body", () => { throw new SyntaxError("fake invalid JSON"); }]
]) {
  test(label + " remains a generic 409 even with linked plans", async () => {
    const h = fixture(409, json);
    await assert.rejects(h.req("/fake-card/medical", "POST", plans), { message: "Błąd HTTP 409" });
    assert.deepEqual(h.counts(), [1, 1]);
  });
}

test("a plain revision conflict does not read the error body for plan details", async () => {
  const h = fixture(409, () => ({ error: "Plan unavailable or changed" }));
  await assert.rejects(h.req("/fake-card", "PUT", { revision: 4 }), { message: "Błąd HTTP 409" });
  assert.deepEqual(h.counts(), [1, 0]);
});

test("linked plan success reads the acknowledgement once", async () => {
  const h = fixture(201, () => ({ revision: 5 }));
  assert.deepEqual(await h.req("/fake-card/medical", "POST", plans), { revision: 5 });
  assert.deepEqual(h.counts(), [1, 1]);
});
