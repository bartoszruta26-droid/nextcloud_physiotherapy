/* SPDX-License-Identifier: MIT */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../apps/nextcloud_patients/js/patients.js"), "utf8");
const start = source.indexOf(" form.addEventListener('submit'");
const end = source.indexOf(" function closeMedical()", start);
assert.ok(start >= 0 && end > start);

test("validation failure preserves the draft and only an explicit corrected retry writes again", async () => {
  const calls = [];
  const fields = ["givenName", "familyName"];
  // A directly invoked handler bypasses HTML maxlength; the server still rejects >100 characters.
  const rejectedName = "X".repeat(101);
  const elements = { id: {value: "fixture"}, revision: {value: "4"},
    givenName: {value: rejectedName}, familyName: {value: "Fikcyjna etykieta"} };
  const submit = { disabled: false };
  const status = { textContent: "" };
  let handler, rejectFirst, resets = 0, refreshes = 0;
  const first = new Promise((_, reject) => { rejectFirst = reject; });
  const form = { elements, querySelector: () => submit, reset() { resets++; },
    addEventListener(_event, fn) { handler = fn; } };
  vm.runInNewContext(source.slice(start, end), {
    fields, form, status,
    req(url, method, data) {
      calls.push([url, method, JSON.parse(JSON.stringify(data))]);
      return calls.length === 1 ? first : Promise.resolve();
    },
    async load() { refreshes++; }
  });
  const event = { preventDefault() {} };
  const pending = handler(event);
  assert.equal(submit.disabled, true);
  await handler(event);
  assert.equal(calls.length, 1);

  rejectFirst(Error("Błąd HTTP 422"));
  await pending;
  assert.equal(submit.disabled, false);
  assert.equal(status.textContent, "Błąd HTTP 422");
  assert.equal(elements.revision.value, "4");
  assert.equal(elements.givenName.value, rejectedName);
  assert.equal(elements.familyName.value, "Fikcyjna etykieta");
  assert.equal(resets, 0);
  assert.equal(refreshes, 0);
  assert.equal(calls.length, 1);

  elements.givenName.value = "Fikcyjna nazwa";
  await handler(event);
  assert.deepEqual(calls, [
    ["/fixture", "PUT", { patient: {givenName: rejectedName, familyName: "Fikcyjna etykieta"}, revision: 4 }],
    ["/fixture", "PUT", { patient: {givenName: "Fikcyjna nazwa", familyName: "Fikcyjna etykieta"}, revision: 4 }]
  ]);
  assert.equal(resets, 1);
  assert.equal(refreshes, 1);
  assert.equal(status.textContent, "Zapisano.");
  assert.equal(submit.disabled, false);
});
