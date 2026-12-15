/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
function between(begin, end) {
    const from = source.indexOf(begin);
    const to = source.indexOf(end, from + begin.length);
    assert.ok(from >= 0 && to > from);
    return source.slice(from, to);
}
const read = between(' async function open()', ' function go(');
const indexFiles = between(' async function indexFiles()', " selector.addEventListener('change'");
const clear = between(" get('clear').addEventListener('click'", " cineStart.addEventListener('click'");
for (const method of ['open', 'indexFiles']) {
    for (const failure of [false, true]) {
        test(`clear invalidates a pending ${method}, rejection=${failure}`, async () => {
            let resolve, reject, handler, parsed = 0, grouped = 0;
            const pending = new Promise((yes, no) => { resolve = yes; reject = no; });
            const file = {size: 132, arrayBuffer: () => pending};
            const input = {files: [file], value: 'fictional'};
            const selector = {disabled: false, replaceChildren() {}};
            const updates = [];
            const api = vm.runInNewContext(`
                let request = 0, indexTicket = 0, index = 0;
                let files = [file], allFiles = [file], groups = [], image = null;
                ${read}
                ${indexFiles}
                ${clear}
                ({open, indexFiles, preview: () => image})
            `, {
                file, input, selector, cine: {stop() {}}, canvas: {}, meta: {},
                clearImage() {}, navigation() {}, cineControls() {}, windowOptions() {},
                reset: () => true, selectGroup() {},
                setStatus: label => updates.push(label),
                dicomParser: {parseDicom() { parsed++; return {}; }},
                PhysioDicomPreview: {decode: () => ({cols: 1, rows: 1, modality: 'TEST'})},
                PhysioDicomSeries: {entry: () => ({}), group() { grouped++; return {groups: [], duplicates: 0}; }},
                get: id => ({textContent: '', addEventListener(type, fn) {
                    assert.equal(id, 'clear');
                    assert.equal(type, 'click');
                    handler = fn;
                }}),
            });
            const work = api[method]();
            handler();
            const length = updates.length;
            // Header sentinel only: no dataset or image bytes.
            const header = new Uint8Array(132);
            header.set([68, 73, 67, 77], 128);
            if (failure) reject(new Error('synthetic read failure'));
            else resolve(header.buffer);
            await work;
            assert.equal(updates.at(-1), 'Wyczyszczono');
            assert.equal(updates.length, length);
            assert.deepEqual([parsed, grouped], [0, 0]);
            assert.equal(selector.disabled, true);
            assert.equal(input.value, '');
            assert.equal(api.preview(), null);
        });
    }
}
