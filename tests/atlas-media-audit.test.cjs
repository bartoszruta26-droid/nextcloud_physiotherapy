const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')

for (const atlas of ['exercise', 'anatomy']) {
    const path = 'apps/nextcloud_' + atlas + '_atlas/js/media-audit.js'
    const source = fs.readFileSync(require('node:path').resolve(__dirname, '..', path), 'utf8')
    function setup(pages) {
        const scope = {
            document: { addEventListener() {} }, OC: { generateUrl: url => url },
            AbortController, setTimeout, clearTimeout,
            fetch: async (_, options) => {
                const page = pages.shift()
                if (typeof page === 'number') return { ok: false, status: page }
                return { ok: true, json: async () => ({
                    setVersion: 'a'.repeat(64), restart: false, partial: false, items: [], next: null, ...page
                }) }
            },
        }
        vm.runInNewContext(source.replace('})()', 'globalThis.api = { inspect, scan }\n})()'), scope)
        return scope.api
    }

    test(atlas + ' availability across pages', async () => {
        for (const [pages, expected] of [
            [[{}], 'empty'], [[{ next: 1 }, { items: [{ fileId: '4' }] }], 'available'],
            [[{ partial: true }], 'partial'], [[{ next: 2 }, { next: 2 }], 'error'],
            [[{ next: 2 }, { setVersion: 'b'.repeat(64) }], 'changed'],
            [[{ items: [{ fileId: '0' }] }], 'error'], [[503], 'error'],
        ]) assert.equal(await setup(pages).inspect('id'), expected)
    })

    test(atlas + ' stops on refusal, rate limit or cancellation', async () => {
        for (const code of [403, 429, 502]) {
            const pages = [code, {}]
            const results = []
            const control = new AbortController()
            const api = setup(pages)
            await api.scan([['one'], ['two']], control.signal, (_, result) => results.push(result))
            assert.deepEqual(results, [{403:'denied',429:'limited',502:'error'}[code]])
            control.abort()
            await api.scan([['three']], control.signal, assert.fail)
            assert.equal(pages.length, 1)
        }
    })
}
