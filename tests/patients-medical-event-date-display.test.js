/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const test = require('node:test');
const {runInNewContext} = require('node:vm');

const source = readFileSync(join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(' function renderMedical(){');
const end = source.indexOf('\n medicalFilter.addEventListener', start);
assert.ok(start >= 0 && end > start);

function renderDates(dates) {
  const ml = {children: [], replaceChildren() { this.children = []; }};
  const ms = {};
  const render = runInNewContext(source.slice(start, end) + '\nrenderMedical', {
    ml, ms, medicalPatient: {archived: true}, medicalFilter: {value: ''},
    detailFields: {}, medicalRows: dates.map((eventDate, i) => ({
      kind: 'visit', eventDate, body: 'Fikcyjny wpis ' + i,
      createdAt: 946684800, id: 'fixture-' + i, sequence: i + 1,
    })),
    el(parent, tag, text) {
      const node = {tag, text, children: []};
      parent.children.push(node);
      return node;
    },
  });
  render();
  return {articles: ml.children, status: ms.textContent};
}

test('absent or non-text event date is not shown as a literal or replaced with the save date', () => {
  const dates = [undefined, null, '', '  ', 946684800, {unexpected: true}];
  const {articles, status} = renderDates(dates);
  assert.deepEqual(articles.map(a => a.children[0].text),
    dates.map(() => 'Wizyta · Brak daty wpisu'));
  assert.ok(articles.every((a, i) => a.children.some(n => n.text === 'Fikcyjny wpis ' + i)));
  assert.equal(status, 'Widoczne wpisy: 6 / 6 na stronie');
});

test('real event date stays visible beside the missing-date entry', () => {
  const {articles} = renderDates([undefined, '2000-02-29']);
  assert.deepEqual(articles.map(a => a.children[0].text),
    ['Wizyta · Brak daty wpisu', 'Wizyta · 2000-02-29']);
});
