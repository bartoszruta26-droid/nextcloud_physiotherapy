const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(' function searchKey(');
const end = source.indexOf('\n search.addEventListener(', start);
assert.ok(start >= 0 && end > start);

test('99 results end pagination, 100 allow a next page, and an empty next page allows return', async () => {
    const list = { children: [], replaceChildren() { this.children = []; } };
    const prev = {}, next = {}, status = {}, requests = [];
    let incoming = [];
    const scope = vm.runInNewContext(`
        let rows=[],offset=0,loadTicket=0,pageLoaded=false;
        ${source.slice(start, end)}
        ({load, setOffset(value){offset=value;}})
    `, {
        list, prev, next, status, search: { value: 'absent' }, state: { value: 'all' },
        button(){},
        el(parent, tag, text) {
            const child = { tag, text, children: [] };
            parent.children.push(child); return child;
        },
        req: async url => { requests.push(url); return incoming; }
    });
    const row = { givenName: 'Fikcyjny', familyName: 'Wpis', archived: false };
    const cases = [
        [0, 99, true, true, 'Na tej stronie nie ma kartotek pasujących do filtrów.'],
        [0, 100, true, false, 'Na tej stronie nie ma kartotek pasujących do filtrów.'],
        [100, 0, false, true, 'Na tej stronie nie ma kartotek.'],
    ];
    for (const [offset, size, noBack, noNext, message] of cases) {
        incoming = Array.from({length: size}, (_, i) => ({...row, id: 'fixture-' + i}));
        scope.setOffset(offset);
        await scope.load();
        assert.equal(prev.disabled, noBack);
        assert.equal(next.disabled, noNext);
        assert.equal(list.children.length, 1);
        assert.equal(list.children[0].text, message);
    }
    assert.deepEqual(requests, ['?offset=0', '?offset=0', '?offset=100']);
});
