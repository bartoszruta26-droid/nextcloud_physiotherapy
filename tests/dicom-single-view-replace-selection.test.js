/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const {setImmediate: flush} = require('node:timers/promises');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
const read = source.indexOf(' async function open()');
const go = source.indexOf(' function go(', read);
const groups = source.indexOf(" const selector=get('series');", go);
const end = source.indexOf(" selector.addEventListener('change'", groups);
assert.ok(read >= 0 && go > read && groups > go && end > groups);

function header(marker) {
    // Only the Part 10 sentinel and a fixture marker; no image or dataset.
    const bytes = new Uint8Array(132);
    bytes[0] = marker;
    bytes.set([68, 73, 67, 77], 128);
    return bytes.buffer;
}

for (const stage of ['index', 'preview', 'preview-during-index']) {
    for (const outcome of ['resolve', 'reject']) {
        test(`replacing the file selection suppresses stale ${stage} ${outcome}`, async () => {
            let resolve, reject, oldReads = 0;
            const pending = new Promise((ok, fail) => {resolve = ok; reject = fail;});
            const older = {size: 132, arrayBuffer() {
                oldReads++;
                return stage === 'index' || oldReads > 1 ? pending : Promise.resolve(header(1));
            }};
            let releaseReplacement, replacementReads = 0;
            const pendingReplacement = new Promise(ok => {releaseReplacement = ok;});
            const replacement = {size: 132, arrayBuffer: async () => {
                return stage === 'preview-during-index' && ++replacementReads === 1 ? pendingReplacement : header(2);
            }};
            const input = {files: [older]};
            const options = [], parses = [], messages = [];
            const nodes = {'series-note': {}, 'index-summary': {}};
            const selector = {
                disabled: true, get value() {return options[0]?.value ?? '';},
                replaceChildren() {options.length = 0;}, append(option) {options.push(option);},
            };
            const canvas = {}, meta = {};
            const api = vm.runInNewContext(`
                let request = 0, indexTicket = 0, index = 0, lastWheel = 0;
                let files = [], allFiles = [], groups = [], image = null;
                function clearImage() {image = null; meta.textContent = '';}
                ${source.slice(read, go)}
                ${source.slice(groups, end)}
                ({indexFiles, current: () => image?.modality})
            `, {
                input, canvas, meta, cine: {stop() {}}, navigation() {},
                windowOptions() {}, cineControls() {}, reset: () => true,
                document: {createElement: tag => (assert.equal(tag, 'option'), {})},
                get: id => id === 'series' ? selector : nodes[id],
                setStatus: label => messages.push(label),
                dicomParser: {parseDicom(bytes, opts) {
                    const marker = bytes[0];
                    parses.push([marker, opts ? 'index' : 'preview']);
                    return {marker};
                }},
                PhysioDicomPreview: {decode: ({marker}) => ({cols: marker, rows: 1, modality: 'fixture-' + marker})},
                PhysioDicomSeries: {
                    entry: ({marker}, i) => ({marker, i}),
                    group: entries => ({
                        groups: entries.map(({marker, i}) => ({
                            items: [i], studyNumber: marker, modality: 'fixture-' + marker,
                        })),
                        duplicates: 0,
                    }),
                },
            });
            const oldIndex = api.indexFiles();
            if (stage !== 'index') await oldIndex;
            assert.equal(oldReads, stage !== 'index' ? 2 : 1);
            const settleOld = () => {
                if (outcome === 'reject') reject(new Error('synthetic stale read failure'));
                else resolve(header(1));
            };
            input.files = [replacement];
            const newIndex = api.indexFiles();
            if (stage === 'preview-during-index') {
                const whileIndexing = messages.slice();
                settleOld();
                await flush();
                assert.equal(api.current(), undefined);
                assert.deepEqual(options, []);
                assert.equal(selector.disabled, true);
                assert.deepEqual(messages, whileIndexing);
                assert.deepEqual(parses, [[1, 'index']]);
                releaseReplacement(header(2));
            }
            await newIndex;
            await flush();
            const checkReplacement = () => {
                assert.equal(api.current(), 'fixture-2');
                assert.equal(canvas.width, 2);
                assert.match(meta.textContent, /fixture-2/);
                assert.deepEqual(options.map(x => x.textContent), ['Badanie 2 / seria 1 (fixture-2, 1 plików)']);
                assert.equal(selector.disabled, false);
                assert.match(nodes['index-summary'].textContent, /Serie: 1; odrzucone: 0/);
            };
            checkReplacement();
            const previousMessages = messages.slice();
            const expected = [...(stage !== 'index' ? [[1, 'index']] : []), [2, 'index'], [2, 'preview']];
            assert.deepEqual(parses, expected);
            if (stage !== 'preview-during-index') settleOld();
            await oldIndex;
            await flush();
            checkReplacement();
            assert.deepEqual(messages, previousMessages);
            assert.deepEqual(parses, expected);
        });
    }
}
