const test=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {conflictLines}=require('../apps/nextcloud_patients/js/lab-import.js');
test('map import positions to TSV lines including header',()=>{
 assert.deepEqual(conflictLines([3,1,1],3),[2,4]);
 for(const positions of [[],[0],[4],[1.5],['1'],null])assert.throws(()=>conflictLines(positions,3));
});
test('store compares normalized rows and closes the cursor',t=>{
 const result=spawnSync('php',['-r',String.raw`
 namespace OCP\DB\QueryBuilder {interface IQueryBuilder {const PARAM_STR_ARRAY=102;}}
 namespace OCP {interface IDBConnection {}}
 namespace OCA\NextcloudPatients\Service {
 require 'apps/nextcloud_patients/lib/Service/LaboratoryStore.php';
 class Access {}
 class Fake implements \OCP\IDBConnection {
  public $records=[], $closed=false;
  public function __call($method,$args){return $this;}
  public function fetch($mode){return array_shift($this->records);}
  public function closeCursor(){$this->closed=true;}
 }
 $db=new Fake();
 $store=new LaboratoryStore($db,new Access());
 $method=new \ReflectionMethod($store,'duplicatePositions');
 $method->setAccessible(true);
 $row=['name'=>'A','loinc'=>'1-2','date'=>'2025-01-01','unit'=>'mg','value'=>0,'low'=>null,'high'=>1];
 $db->records[]=['payload'=>json_encode($row)];
 $other=['unit'=>'Mg']+$row;
 $positions=$method->invoke($store,'patient',[$other,['value'=>-0.0]+$row,['low'=>0]+$row,$other]);
 if($positions!==[2,4]||!$db->closed)exit(1);
 }
`],{cwd:require('node:path').resolve(__dirname,'..'),encoding:'utf8'});
 if(result.error?.code==='ENOENT')return t.skip('requires php-cli');
 assert.equal(result.status,0,result.stderr);
});
