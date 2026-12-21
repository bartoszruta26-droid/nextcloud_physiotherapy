/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {create, MAX_TEMPLATES} = require('../js/plan-section-templates.js');

const item = notes => ({
  exerciseId: 'fixture', title: 'Fikcyjna pozycja', section: 'Fikcyjna sekcja',
  notes, sets: 0, repetitions: 0, durationSeconds: 0, restSeconds: 0,
});

function fullSession() {
  const session = create();
  session.save('Pierwszy', [item('Treść pierwszego')]);
  session.save('Żółć', [item('Polska nazwa')]);
  for (let i = 2; i < MAX_TEMPLATES; ++i) session.save('Szablon ' + i, [item('Próba')]);
  return session;
}

test('renaming a snapshot at capacity consumes no new slot and retires the old key', () => {
  const session = fullSession();
  assert.equal(session.rename('Pierwszy', ' Nowa nazwa '), 'Nowa nazwa');
  assert.equal(session.load('Pierwszy'), null);
  const updated = session.load('Nowa nazwa');
  assert.deepEqual(updated, [item('Treść pierwszego')]);
  updated[0].notes = 'Zmieniona kopia';
  assert.deepEqual(session.load('Nowa nazwa'), [item('Treść pierwszego')]);
  assert.equal(session.list().length, MAX_TEMPLATES);
  assert.throws(() => session.save('Dodatkowy', [item('Próba')]), /Limit/);
});

test('a decomposed Polish alias cannot overwrite a different template at capacity', () => {
  const session = fullSession();
  const alias = 'Żółć'.normalize('NFD');
  assert.notEqual(alias, 'Żółć');
  const before = session.list();
  assert.throws(() => session.rename('Pierwszy', alias), /istnieje/);
  assert.deepEqual(session.list(), before);
  assert.deepEqual(session.load('Pierwszy'), [item('Treść pierwszego')]);
  assert.deepEqual(session.load(alias), [item('Polska nazwa')]);
});
