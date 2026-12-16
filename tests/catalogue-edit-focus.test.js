/* SPDX-License-Identifier: MIT */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../js/catalogue.js"), "utf8");
const binding = source.split("\n").find(line => line.includes("button(item,'Edytuj'"));
assert.ok(binding);

test("editing an exercise opens the form before focusing its filled title", () => {
  let edit, focusCalls = 0;
  const editor = { open: false };
  const previous = { name: "presentationOnly", value: "Niezależna wartość" };
  const title = { name: "title", value: "Stary tytuł", focus() {
    assert.equal(editor.open, true);
    assert.equal(this.value, "Ćwiczenie fikcyjne");
    focusCalls++;
  } };
  const description = { name: "description", value: "Stary opis" };
  const repetitions = { name: "repetitions", value: "99" };
  const elements = Object.assign([title, description, repetitions, previous], { title });
  const row = Object.freeze({ title: "Ćwiczenie fikcyjne", description: "", repetitions: 0 });
  vm.runInNewContext(binding, {
    form: { elements }, row, item: {},
    document: { getElementById(id) { assert.equal(id, "physio-editor"); return editor; } },
    button(_item, label, fn) { assert.equal(label, "Edytuj"); edit = fn; }
  });
  edit();
  assert.equal(focusCalls, 1);
  assert.equal(description.value, "");
  assert.equal(repetitions.value, 0);
  assert.equal(previous.value, "Niezależna wartość");
  assert.equal(row.title, "Ćwiczenie fikcyjne");
});
