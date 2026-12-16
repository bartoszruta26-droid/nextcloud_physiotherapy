<?php
declare(strict_types=1);
// Only synthetic data in the disposable CLI smoke container.
if(PHP_SAPI!=='cli'||getenv('PHYSIO_DISPOSABLE_SMOKE')!=='1'||$argc!==2||!in_array($argv[1],['seed','verify'],true)){fwrite(STDERR,"Disposable fixture required\n");exit(2);}
define('OC_CONSOLE',1);
try{
 require_once __DIR__.'/lib/versioncheck.php';
 require_once __DIR__.'/lib/base.php';
 if(\OCP\Server::get(\OCP\IConfig::class)->getSystemValue('dbtype')!=='sqlite3')throw new RuntimeException('Expected disposable SQLite');
 foreach(['nextcloud_physiotherapy','nextcloud_patients'] as $app)\OCP\Server::get(\OCP\App\IAppManager::class)->loadApp($app);
 $db=\OCP\Server::get(\OCP\IDBConnection::class);
 $patients=new \OCA\NextcloudPatients\Service\PatientStore($db);
 $exercises=new \OCA\NextcloudPhysiotherapy\Service\ExerciseStore($db);
 $plans=new \OCA\NextcloudPhysiotherapy\Service\PlanStore($db);
 $grants=new \OCA\NextcloudPhysiotherapy\Service\PlanShareStore($db,$plans);
 $owner='smoke_restart_owner';$recipient='smoke_restart_recipient';
 $data=\OCA\NextcloudPatients\Service\PatientData::validate(['givenName'=>'Synthetic','familyName'=>'Restart']);
 $entry=\OCA\NextcloudPatients\Service\MedicalEntryData::validate(['kind'=>'visit','eventDate'=>'2020-01-01','body'=>'Synthetic restart']);
 $exercise=\OCA\NextcloudPhysiotherapy\Service\ExerciseData::validate(['title'=>'Synthetic restart exercise','category'=>'fitness']);
 $check=static function(bool $ok,string $label):void{if(!$ok)throw new RuntimeException($label);echo "PASS ".$label."\n";};
 $other='smoke_restart_other';
 if($argv[1]==='seed'){
  $check($patients->list($owner,0)===[]&&$exercises->list($owner)===[]&&$plans->list($owner)===[],'restart fixture starts empty');
  $id=$patients->create($owner,$data);
  $check($patients->appendEntry($owner,$id,1,$entry)!==null,'seed persistent medical entry');
  $eid=$exercises->create($owner,$exercise);
  $check($exercises->share($eid,$owner,$recipient),'seed persistent exercise share');
  $plan=\OCA\NextcloudPhysiotherapy\Service\PlanData::validate(['title'=>'Synthetic restart plan','items'=>[['exerciseId'=>$eid]]],$exercises->list($owner));
  $pid=$plans->create($owner,$plan);
  $check($grants->create($owner,$pid,$recipient,1,1)!==null,'seed persistent plan grant');
  // Simulate the 0.3.0 payload, before communication preferences existed.
  $legacy=['givenName'=>'Synthetic','familyName'=>'Other','birthDate'=>'2000-02-29','phone'=>'','email'=>''];
  $patients->create($other,$legacy);
  $otherExercise=$exercises->create($other,array_replace($exercise,['title'=>'Other exercise']));
  $plans->create($other,\OCA\NextcloudPhysiotherapy\Service\PlanData::validate(['title'=>'Other plan','items'=>[['exerciseId'=>$otherExercise]]],$exercises->list($other)));
  echo "PASS restart fixture seeded\n";
 }else{
  $rows=$patients->list($owner,0);
  $check(count($rows)===1&&$rows[0]['givenName']==='Synthetic'&&$rows[0]['familyName']==='Restart'&&$rows[0]['revision']===2,'patient persisted across restart');
  // Reading medical entries itself records medical_read. Inspect persisted
  // audit first, then independently verify the new read event.
  $history=$patients->auditHistory($owner,$rows[0]['id'],0);
  $check($history!==null&&count($history['items'])===2&&!$history['hasMore'],'audit count persisted across restart');
  $actions=array_column($history['items'],'action');
  sort($actions);
  $check($actions===['create','medical_append'],'audit actions persisted across restart');
  $entries=$patients->entries($owner,$rows[0]['id'],0);
  $check(count($entries)===1&&$entries[0]['body']===$entry['body'],'medical entry persisted across restart');
  $history=$patients->auditHistory($owner,$rows[0]['id'],0);
  $check($history!==null&&count($history['items'])===3&&!$history['hasMore'],'audit records read after restart');
  $actions=array_column($history['items'],'action');
  sort($actions);
  $check($actions===['create','medical_append','medical_read'],'audit read is included exactly once');
  $catalogue=$exercises->list($owner);
  $check(count($catalogue)===1&&$catalogue[0]['title']===$exercise['title'],'exercise persisted across restart');
  $shared=$exercises->list($recipient);
  $check(count($shared)===1&&$shared[0]['id']===$catalogue[0]['id']&&!$shared[0]['editable'],'exercise share persisted across restart');
  $saved=$plans->list($owner);
  $check(count($saved)===1&&$saved[0]['title']==='Synthetic restart plan'&&$saved[0]['revision']===1,'plan persisted across restart');
  $incoming=$grants->incoming($recipient,0)['items'];
  $check(count($incoming)===1&&$incoming[0]['title']===$saved[0]['title'],'plan grant persisted across restart');
  $check(array_column($patients->list($other,0),'familyName')===['Other']&&$patients->entries($other,$rows[0]['id'],0)===null,'patient isolation after restart');
  $legacy=$patients->list($other,0)[0];
  $upgraded=\OCA\NextcloudPatients\Service\PatientData::validate($legacy);
  $check($upgraded['preferredName']===''&&$upgraded['preferredLanguage']===''&&$upgraded['preferredContact']==='','legacy preferences not inferred');
  $upgraded['preferredContact']='in_person';
  $check($patients->change($other,$legacy['id'],1,$upgraded,false),'edit legacy payload');
  $updated=$patients->list($other,0)[0];
  $check($updated['id']===$legacy['id']&&$updated['birthDate']==='2000-02-29'&&$updated['preferredContact']==='in_person'&&$updated['revision']===2,'legacy upgrade preserves identity and increments revision');
  $check(array_column($exercises->list($other),'title')===['Other exercise'],'exercise isolation after restart');
  $check(array_column($plans->list($other),'title')===['Other plan']&&$plans->find($other,$saved[0]['id'])===null,'plan isolation after restart');
  $check($grants->incoming($other,0)['items']===[]&&$grants->outgoing($other,$saved[0]['id'])===[],'grant isolation after restart');
  $check($patients->appendEntry($owner,$rows[0]['id'],2,$entry)!==null,'write after restart');
  $check(count($patients->entries($owner,$rows[0]['id'],0))===2,'new entry persisted after restart');
  echo "PASS restart fixture verified\n";
 }
}catch(\Throwable $e){fwrite(STDERR,"Restart fixture failed: ".$e->getMessage()."\n");exit(1);}
