const test = require('node:test')
const assert = require('node:assert/strict')
const scope = {URL,window:{}}
require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../apps/nextcloud_anatomy_atlas/js/layers.js'),'utf8'),scope)
const origin = 'https://cloud.example'
const search = (ids,keys,base='/apps/exercises?offset=10#old') =>
    scope.atlasExerciseSearch(base,origin,new Set(ids),keys,'all','any')
test('empty selection and foreign URLs cannot launch a search',()=>{
    assert.equal(search([],[]),null)
    assert.equal(search(['a'],[],'//example.org'),null)
})
test('mixed query preserves sides, unique filters and both modes',()=>{
    const url = new URL(search(['a','a'],['acl-left','acl-right','acl-left']))
    const p = url.searchParams
    assert.deepEqual(p.getAll('selectedMuscles[]'),['a'])
    assert.deepEqual(p.getAll('extraStructures[]'),['acl-left','acl-right'])
    assert.equal(p.get('matchMode'),'all')
    assert.equal(p.get('structureMode'),'any')
    assert.equal(p.has('offset'),false)
    assert.equal(url.hash,'')
})
test('only partially selected sets report missing members',()=>{
    const groups = [['full',['a']],['partial',['a','b']],['absent',['c']]]
    const result = scope.atlasPartialTargets(new Set(['a']),groups)
    assert.equal(result.length,1)
    assert.equal(result[0].key,'partial')
    assert.deepEqual([...result[0].missing],['b'])
})
