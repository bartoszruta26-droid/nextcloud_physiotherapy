/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const filters = require('../js/catalogue-filter.js');
const src = fs.readFileSync(path.join(__dirname, '../js/catalogue.js'), 'utf8');
const start = src.indexOf(' async function refresh()');
const end = src.indexOf(" form.addEventListener('submit'", start);
assert.ok(start >= 0 && end > start);

test('refresh removes an unavailable region without resetting another catalogue filter', async () => {
    const region = {value: 'Łokieć', options: [{value: ''}, {value: 'Łokieć'}],
        replaceChildren() { this.options = []; this.value = ''; }};
    const replacement = [
        {id:'retained', title:'Fikcyjny wpis', bodyRegion:'Bark', category:'fitness'},
        {id:'other', title:'Inny wpis', bodyRegion:'Bark', category:'gymnastics'},
        {id:'leg', title:'Inny obszar', bodyRegion:'Kolano', category:'fitness'},
    ];
    const observed = [];
    const scope = vm.runInNewContext(`
        let refreshTicket = 0, rows = [];
        const category = {value:'fitness'};
        const fixedArea = 'shoulder';
        function render() {
            observe(PhysioCatalogueFilter.filterRows(rows,
                {region:region.value, category:category.value, area:fixedArea}).map(row => row.id));
        }
        ${src.slice(start, end)}
        ({refresh, category})
    `, {
        PhysioCatalogueFilter: filters, region, request: async () => replacement,
        notify() {}, observe: rows => observed.push(Array.from(rows)),
        add(parent, kind, value) {
            assert.equal(kind, 'option');
            const option = {textContent:value, value:''};
            parent.options.push(option);
            return option;
        },
    });
    await scope.refresh();
    assert.equal(region.value, '');
    assert.equal(scope.category.value, 'fitness');
    assert.deepEqual(region.options.map(option => option.value), ['', 'Bark', 'Kolano']);
    assert.deepEqual(observed, [['retained']]);
});
