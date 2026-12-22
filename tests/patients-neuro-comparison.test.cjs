const assert = require('node:assert/strict')
const test = require('node:test')
const vm = require('node:vm')
const fs = require('node:fs')
const path = require('node:path')
const source = fs.readFileSync(path.resolve(__dirname, '../apps/nextcloud_patients/js/neurology.js'), 'utf8')
const api = {}
vm.runInNewContext(source.replace('globalThis.PatientNeurology=', 'globalThis.helpers={indexExams,compareExams};globalThis.PatientNeurology='), api)
const { indexExams, compareExams } = api.helpers
const point = (sequence, values) => ({ date:'2026-01-01', sequence, ...values })
function compare(...series) {
    const exams = indexExams(series)
    assert.equal(exams.length, 2)
    return Array.from(compareExams(...exams), pair => [pair.side, pair.state])
}

test('same-day entries use numeric sequence and preserve zero as text', () => {
    assert.deepEqual(compare({points:[point(10,{right:'0'}),point(2,{left:'0'})]}),
        [['left','onlyFirst'],['right','onlySecond']])
})
test('compares both sides and unsided results separately', () => {
    assert.deepEqual(compare({points:[point(1,{left:'a',right:'b'}),point(2,{left:'a',right:'c'})]},
        {points:[point(1,{central:'a'}),point(2,{central:'b'})]}),
        [['left','same'],['right','different'],['central','different']])
})
test('does not merge separate series with identical labels', () => {
    assert.deepEqual(compare({region:'A',points:[point(1,{left:'a'})]},
        {region:'A',points:[point(2,{left:'a'})]}), [['left','onlyFirst'],['left','onlySecond']])
})
test('multiple values are retained without arbitrary pairing', () => {
    const group = {points:[point(1,{left:'a'}),point(1,{left:'b'}),point(2,{left:'b'})]}
    assert.deepEqual(compare(group), [['left','multiple']])
    assert.equal(compareExams(...indexExams([group]))[0].a.length, 2)
})
