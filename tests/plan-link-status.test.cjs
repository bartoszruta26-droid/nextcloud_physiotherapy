const test=require('node:test')
const assert=require('node:assert/strict')
const {linkSummary}=require('../js/public-plan-review.js')
const none={protected:0,unprotected:0,extended:0,noExpiry:0}
test('direct link report distinguishes mixed access and never prints additional fields',()=>{
 const summary=linkSummary({protected:2,unprotected:1,extended:1,noExpiry:2,token:'secret'})
 assert.match(summary,/Bez hasła: 1/)
 assert.match(summary,/Z hasłem: 2/)
 assert.match(summary,/terminu ważności: 2/)
 assert.match(summary,/odczyt: 1/)
 assert.doesNotMatch(summary,/secret/)
})
test('empty result only describes direct links',()=>{
 assert.match(linkSummary(none),/bezpośrednich/)
 assert.doesNotMatch(linkSummary({...none,protected:1}),/Uwaga/)
})
test('incomplete or inconsistent reports cannot appear as zero links',()=>{
 for(const data of [null,{},[],{...none,protected:'0'},{...none,noExpiry:1},{...none,extended:-1},{...none,protected:101}])
  assert.throws(()=>linkSummary(data))
})
