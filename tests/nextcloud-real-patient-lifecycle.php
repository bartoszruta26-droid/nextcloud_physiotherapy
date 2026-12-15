<?php
declare(strict_types=1);
// Only for a freshly installed disposable CLI fixture. Never include in app packages.
if(PHP_SAPI!=='cli'||getenv('PHYSIO_DISPOSABLE_SMOKE')!=='1'||$argc!==2||$argv[1]!=='/var/www/html'){
 fwrite(STDERR,"Disposable fixture required\n");exit(2);
}
define('OC_CONSOLE',1);
$completed=false;
$stage='bootstrap';
register_shutdown_function(static function()use(&$completed,&$stage):void{
 if(!$completed)fwrite(STDERR,"Fixture stopped at stage: ".$stage."\n");
});
try{
 require_once $argv[1].'/lib/versioncheck.php';
 require_once $argv[1].'/lib/base.php';
 $stage='database configuration';
if(\OC::$server->getConfig()->getSystemValue('dbtype')!=='sqlite3'){
 throw new RuntimeException('Expected disposable SQLite database');
}
$stage='app loading';
foreach(['nextcloud_physiotherapy','nextcloud_patients'] as $app){
 \OC_App::loadApp($app);
}
$stage='database connection';
$db=\OC::$server->getDatabaseConnection();
function check(bool $ok,string $label):void{
 if(!$ok)throw new RuntimeException('Fixture failed: '.$label);
 echo 'PASS '.$label."\n";
}
$stage='patient lifecycle';
$uid='smoke_fixture_owner';
$patients=new \OCA\NextcloudPatients\Service\PatientStore($db);
$data=\OCA\NextcloudPatients\Service\PatientData::validate(['givenName'=>'Synthetic','familyName'=>'Fixture']);
check($patients->list($uid,0)===[],'empty patient store');
$id=$patients->create($uid,$data);
$rows=$patients->list($uid,0);
check(count($rows)===1&&$rows[0]['id']===$id&&$rows[0]['revision']===1&&$rows[0]['archived']===false,'create and read patient');
check($patients->change($uid,$id,1,null,true),'archive patient');
$rows=$patients->list($uid,0);
check($rows[0]['archived']===true&&$rows[0]['revision']===2,'persist archive flag');
check($patients->restore($uid,$id,2),'restore patient');
$rows=$patients->list($uid,0);
check($rows[0]['archived']===false&&$rows[0]['revision']===3,'persist restored flag');
$data['givenName']='Updated fixture';
check($patients->change($uid,$id,3,$data,false),'update patient');
$rows=$patients->list($uid,0);
check($rows[0]['givenName']==='Updated fixture'&&$rows[0]['revision']===4,'persist updated data');
$entry=\OCA\NextcloudPatients\Service\MedicalEntryData::validate(['kind'=>'visit','eventDate'=>'2020-01-01','body'=>'Synthetic fixture only']);
$result=$patients->appendEntry($uid,$id,4,$entry);
check($result!==null&&$result['revision']===5,'append fixture entry');
$entries=$patients->entries($uid,$id,0);
check(count($entries)===1&&$entries[0]['id']===$result['id'],'read fixture entry');
$completed=true;
echo "PASS disposable patient database lifecycle\n";
}catch(\Throwable $e){
 fwrite(STDERR,"Fixture error at ".$stage.": ".get_class($e).": ".$e->getMessage()."\n");
 exit(1);
}
