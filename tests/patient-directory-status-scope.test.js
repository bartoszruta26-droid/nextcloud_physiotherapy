/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const root = path.join(__dirname, '../apps/nextcloud_patients');
const html = fs.readFileSync(path.join(root, 'templates/main.php'), 'utf8');
const source = fs.readFileSync(path.join(root, 'js/patients.js'), 'utf8');
const start = source.indexOf(' function searchKey(');
const end = source.indexOf('\n const foldToggle', start);
assert.ok(start >= 0 && end > start);

test('directory status remains a separate, initially empty status region', () => {
    assert.equal([...html.matchAll(/\bid="patient-status"/g)].length, 1);
    const status = /<p\b[^>]*\bid="patient-status"[^>]*\brole="status"[^>]*>\s*<\/p>/;
    const results = /<div\b[^>]*\bid="patient-list"[^>]*>\s*<\/div>/;
    assert.match(html, status);
    assert.match(html, results);
    assert.ok(html.search(status) < html.search(results));
});

test('a local no-match filter changes the list, not the last confirmed page status', async () => {
    const records = [
        {givenName:'Próba', familyName:'Alfa', archived:false},
        {givenName:'Próba', familyName:'Beta', archived:false},
    ];
    const list = {children:[], replaceChildren(){ this.children = []; }};
    function el(parent,tag,text='') {
        const node = {tag,text,children:[]};
        parent.children.push(node);
        return node;
    }
    const status = {textContent:''};
    const search = {value:'',dataset:{foldDiacritics:'false'}};
    const calls = [];
    const context = {
        list, status, search, el, button(){}, state:{value:'all'},
        rows:[], pageLoaded:false, loadTicket:0, offset:0, prev:{}, next:{},
        async req(url){ calls.push(url); return records; },
    };
    const actions = vm.runInNewContext(source.slice(start,end)+'\n({loadPage,render})',context);
    await actions.loadPage(0);
    assert.equal(status.textContent,'Załadowano rekordy na stronie: 2');
    search.value = 'Fikcyjny brak dopasowania';
    actions.render();
    assert.deepEqual(list.children.map(node=>[node.tag,node.text]),
        [['p','Na tej stronie nie ma kartotek pasujących do filtrów.']]);
    assert.equal(status.textContent,'Załadowano rekordy na stronie: 2');
    search.value = '';
    actions.render();
    assert.deepEqual(list.children.map(node=>node.children[0].text),['Próba Alfa','Próba Beta']);
    assert.deepEqual(calls,['?offset=0']);
});
