const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const s=require('node:fs').readFileSync(require('node:path').join(__dirname,'../apps/nextcloud_patients/js/body-map.js'),'utf8')
const {mapSeries,mapChange}=vm.runInNewContext(s.slice(s.indexOf(' function mapSeries'),s.indexOf(' function timeline'))+';({mapSeries,mapChange})')
const point={region:'Bark',side:'left',type:'NRS',series:0,unit:'pkt',value:'0'}
test('history separates sides, routes, qualities and measurement series',()=>{
 const groups=mapSeries({'2026-02-02':[point,point], '2026-02-01':[point,{...point,side:'right'},{...point,target:{region:'A',side:'left'}},{...point,target:{region:'A',side:'right'}},{...point,quality:'q'},{...point,series:1}]})
 assert.equal(groups.length,6)
 assert.deepEqual([...groups[0].dates.keys()],['2026-02-01','2026-02-02'])
 assert.equal(groups[0].dates.get('2026-02-02').length,2)
})
test('missing observations remain distinct from zero',()=>{
 for(const value of [null,undefined,'',false,'bad'])assert.equal(mapChange(point,{...point,value}),null)
 assert.equal(mapChange(point,undefined),null)
 assert.equal(mapChange(point,{...point,series:1}),null)
 assert.equal(mapChange(point,point),0)
 assert.equal(mapChange({...point,value:'3.2'},point),-3.2)
})
