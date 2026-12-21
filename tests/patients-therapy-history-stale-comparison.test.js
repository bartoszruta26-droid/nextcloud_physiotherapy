/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../apps/nextcloud_patients/js/therapy-history.js'), 'utf8');
const start = source.indexOf(' function previousStart(');
const end = source.indexOf(" panel.querySelector('[data-load]')", start);
assert.ok(start >= 0 && end > start);

const response = startDate => ({
    ok: true, json: async () => ({ zone: 'UTC', days: { [startDate]: {} } }),
});

for (const fails of [false, true]) {
    test(`late ${fails ? 'failure' : 'success'} of a comparison cannot replace a newer period`, async () => {
        let finishPrior, comparisonSignal, calls = 0;
        const priorStarted = new Promise(resolve => { finishPrior = resolve; });
        let finishOld;
        const oldResponse = new Promise(resolve => { finishOld = resolve; });
        const calendar = { value: '2032-03-20' };
        const status = { textContent: '' };
        const body = { value: null, replaceChildren(value) { this.value = value; } };
        const load = vm.runInNewContext(`
            let patient='aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',request=null,offset=0,hasMore=false;
            ${source.slice(start, end)}
            load;
        `, {
            AbortController, URL, Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: 'UTC' }) }) },
            location: new URL('https://example.invalid/'), OC: { requestToken: 'synthetic' },
            calendar, status, body, next: {}, prev: {}, panel: { dataset: { url: '/mock/PATIENTID' } },
            document: { createDocumentFragment: () => [] },
            renderPeriod(data, fragment) {
                fragment.push(Object.keys(data.days)[0]);
                status.textContent = 'Wynik: ' + fragment.at(-1);
            },
            comparePeriods(fragment) { fragment.push('comparison'); },
            async fetch(url, { signal }) {
                calls++;
                switch (url.searchParams.get('date')) {
                case '2032-03-20': return response('2032-03-01');
                case '2032-02-01': comparisonSignal = signal; finishPrior(); return oldResponse;
                case '2032-04-20': return response('2032-04-01');
                default: assert.fail('Unexpected date requested');
                }
            },
        });
        const older = load(0, 'month', true);
        await priorStarted;
        calendar.value = '2032-04-20';
        await load(0, 'month');
        assert.equal(comparisonSignal.aborted, true);
        assert.deepEqual(body.value, ['2032-04-01']);
        assert.equal(status.textContent, 'Wynik: 2032-04-01');
        finishOld(fails ? { ok: false } : response('2032-02-01'));
        await older;
        assert.equal(calls, 3);
        assert.deepEqual(body.value, ['2032-04-01']);
        assert.equal(status.textContent, 'Wynik: 2032-04-01');
    });
}
