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
if(\OCP\Server::get(\OCP\IConfig::class)->getSystemValue('dbtype')!=='sqlite3'){
 throw new RuntimeException('Expected disposable SQLite database');
}
$stage='app loading';
foreach(['nextcloud_physiotherapy','nextcloud_patients'] as $app){
 \OCP\Server::get(\OCP\App\IAppManager::class)->loadApp($app);
}
$stage='database connection';
$db=\OCP\Server::get(\OCP\IDBConnection::class);
function check(bool $ok,string $label):void{
 if(!$ok)throw new RuntimeException('Fixture failed: '.$label);
 echo 'PASS '.$label."\n";
}
$stage='native sharing interface compatibility';
$shareManager=\OCP\Server::get(\OCP\Share\IManager::class);
foreach(['shareApiEnabled','sharingDisabledForUser','shareApiAllowLinks','shareApiLinkEnforcePassword','shareApiLinkDefaultExpireDate','shareApiLinkDefaultExpireDateEnforced','shareApiLinkDefaultExpireDays','currentUserCanEnumerateTargetUser','shareWithGroupMembersOnly','shareApiInternalDefaultExpireDate','shareApiInternalDefaultExpireDateEnforced','shareApiInternalDefaultExpireDays'] as $method){
 check(is_callable([$shareManager,$method]),'native sharing method '.$method);
}
$accountDirectory=\OCP\Server::get(\OCP\IUserManager::class);
$guestAccess=new \OCA\NextcloudPhysiotherapy\Service\GuestAccessService($accountDirectory);
check(!$guestAccess->eligibleAccount('smoke_missing_account_xyz'),'unknown native account denied');
$session=\OCP\Server::get(\OCP\IUserSession::class);
$groupManager=\OCP\Server::get(\OCP\IGroupManager::class);
check(is_callable([$groupManager,'getUserGroupIds']),'native group lookup available');
$policy=new \OCA\NextcloudPhysiotherapy\Service\NativeAccountPlanPolicy($session,$guestAccess,$shareManager,$groupManager);
check($session->getUser()===null,'fixture has no authenticated user');
$denied=false;
try{$policy->authorize('smoke_missing_account_xyz',1,100);}catch(\InvalidArgumentException $e){$denied=true;}
check($denied,'native policy denies unauthenticated preparation');
$stage='migration schema checks';
foreach([
 'physio_patients'=>['owner','revision','archived'],
 'physio_medical_entries'=>['owner','patient_id','seq'],
 'physio_plans'=>['owner','revision'],
 'physio_public_plans'=>['owner','token_digest','expires_at','revoked_at'],
 'physio_cal_map'=>['owner_id','scope_key','uid_key','calendar_id','sequence_no']
] as $table=>$columns){
 $query=$db->getQueryBuilder();
 $cursor=$query->select(...$columns)->from($table)->setMaxResults(1)->executeQuery();
 $cursor->closeCursor();
 echo "PASS installed schema ".$table."\n";
}
$stage='patient lifecycle';
$uid='smoke_fixture_owner';
$patients=new \OCA\NextcloudPatients\Service\PatientStore($db);
$data=\OCA\NextcloudPatients\Service\PatientData::validate(['givenName'=>'Synthetic','familyName'=>'Fixture']);
check($patients->list($uid,0)===[],'empty patient store');
$id=$patients->create($uid,$data);
$other='smoke_fixture_other';
$otherPatient=$patients->create($other,$data);
check(array_column($patients->list($other,0),'id')===[$otherPatient],'second owner sees only own patient');
check(!$patients->change($other,$id,1,null,true),'foreign archive denied');
$rows=$patients->list($uid,0);
check(count($rows)===1&&$rows[0]['id']===$id&&$rows[0]['revision']===1&&$rows[0]['archived']===false,'create and read patient');
check(!$patients->change($uid,$id,0,null,true),'reject stale archive revision');
check($patients->change($uid,$id,1,null,true),'archive patient');
$rows=$patients->list($uid,0);
check($rows[0]['archived']===true&&$rows[0]['revision']===2,'persist archive flag');
check(!$patients->change($uid,$id,2,$data,false),'reject editing archived fixture');
check(!$patients->restore($uid,$id,1),'reject stale restore revision');
check(!$patients->restore($other,$id,2),'foreign restore denied');
check($patients->restore($uid,$id,2),'restore patient');
$rows=$patients->list($uid,0);
check($rows[0]['archived']===false&&$rows[0]['revision']===3,'persist restored flag');
check(!$patients->restore($uid,$id,3),'reject restore of active fixture');
$data['givenName']='Updated fixture';
check($patients->change($uid,$id,3,$data,false),'update patient');
$rows=$patients->list($uid,0);
check($rows[0]['givenName']==='Updated fixture'&&$rows[0]['revision']===4,'persist updated data');
$entry=\OCA\NextcloudPatients\Service\MedicalEntryData::validate(['kind'=>'visit','eventDate'=>'2020-01-01','body'=>'Synthetic fixture only']);
check($patients->appendEntry($uid,$id,3,$entry)===null,'reject stale medical entry revision');
check($patients->entries($uid,$id,0)===[],'no entry persisted after stale revision');
$result=$patients->appendEntry($uid,$id,4,$entry);
check($result!==null&&$result['revision']===5,'append fixture entry');
$entries=$patients->entries($uid,$id,0);
check(count($entries)===1&&$entries[0]['id']===$result['id'],'read fixture entry');
check($patients->entries($other,$id,0)===null&&$patients->auditHistory($other,$id,0)===null&&$patients->measurementHistory($other,$id)===null,'foreign clinical history hidden');
check($patients->appendEntry($other,$id,5,$entry)===null&&!$patients->change($other,$id,5,$data,false),'foreign clinical writes denied');
$correction=\OCA\NextcloudPatients\Service\MedicalEntryData::validate(['kind'=>'correction','eventDate'=>'2020-01-02','body'=>'Synthetic correction','corrects'=>$result['id']]);
$fixed=$patients->appendEntry($uid,$id,5,$correction);
check($fixed!==null&&$fixed['revision']===6,'append correction');
$entries=$patients->entries($uid,$id,0);
check(count($entries)===2,'retain original and correction');
check($entries[0]['corrects']===$result['id']&&$entries[0]['sequence']===6,'correction reference and sequence');
check($entries[1]['body']===$entry['body']&&$entries[1]['sequence']===5,'original entry remains unchanged');
$history=$patients->auditHistory($uid,$id,0);
check(is_array($history)&&isset($history['items'],$history['hasMore']),'audit response structure');
$actions=array_column($history['items'],'action');
foreach(['create','archive','restore','update','medical_append'] as $action){
 check(in_array($action,$actions,true),'audit records '.$action);
}
$stage='measurement lifecycle';
$measurement=\OCA\NextcloudPatients\Service\MedicalEntryData::validate(['kind'=>'measurement','eventDate'=>'2020-01-03','body'=>'Synthetic measurement','details'=>['metric'=>'Fixture','value'=>'10','unit'=>'deg','method'=>'Synthetic']]);
$m1=$patients->appendEntry($uid,$id,6,$measurement);
check($m1!==null&&$m1['revision']===7,'append first measurement');
$measurement['details']['value']='20';
$m2=$patients->appendEntry($uid,$id,7,$measurement);
check($m2!==null&&$m2['revision']===8,'append second measurement');
$measurements=$patients->measurementHistory($uid,$id);
check($measurements!==null&&$measurements['complete']&&count($measurements['groups'])===1,'measurement group available');
$group=$measurements['groups'][0];
check(array_column($group['points'],'value')===['10','20'],'measurement chronology');
check($group['summary']['count']===2&&abs($group['summary']['mean']-15)<1e-10,'synthetic mean');
check(abs($group['summary']['difference']-10)<1e-10,'synthetic difference');
$correction['corrects']=$m1['id'];
$corrected=$patients->appendEntry($uid,$id,8,$correction);
check($corrected!==null&&$corrected['revision']===9,'append measurement correction');
$measurements=$patients->measurementHistory($uid,$id);
check($measurements['complete']&&$measurements['excluded']===1,'exclude corrected measurement');
check(array_column($measurements['groups'][0]['points'],'value')===['20'],'retain uncorrected measurement');
check($measurements['groups'][0]['summary']['sampleSd']===null,'singleton sample deviation unavailable');
echo "PASS disposable patient database lifecycle\n";
$stage='correction rollback';
$invalidCorrection=$correction;
$invalidCorrection['corrects']=str_repeat('f',32);
$rejected=false;
try{$patients->appendEntry($uid,$id,9,$invalidCorrection);}catch(\InvalidArgumentException $e){$rejected=true;}
check($rejected,'missing correction reference rejected');
$rows=$patients->list($uid,0);
check($rows[0]['revision']===9,'failed correction preserves revision');
check(count($patients->entries($uid,$id,0))===5,'failed correction adds no entry');
$next=$patients->appendEntry($uid,$id,9,$entry);
check($next!==null&&$next['revision']===10,'valid append succeeds after rollback');
check(count($patients->entries($uid,$id,0))===6,'valid append persists exactly once');
$stage='audit pagination';
$auditOwner='smoke_fixture_audit';
$auditId=$patients->create($auditOwner,$data);
for($revision=1;$revision<=52;$revision++){
 if(!$patients->change($auditOwner,$auditId,$revision,$data,false))throw new RuntimeException('Synthetic audit update failed');
}
$auditFirst=$patients->auditHistory($auditOwner,$auditId,0);
$auditSecond=$patients->auditHistory($auditOwner,$auditId,50);
check(count($auditFirst['items'])===50&&$auditFirst['hasMore'],'audit first page boundary');
check(count($auditSecond['items'])===3&&!$auditSecond['hasMore'],'audit remaining records');
$auditActions=array_count_values(array_column(array_merge($auditFirst['items'],$auditSecond['items']),'action'));
check($auditActions===['update'=>52,'create'=>1]||($auditActions['update']??0)===52&&($auditActions['create']??0)===1,'audit complete action counts');
check($patients->auditHistory($auditOwner,$auditId,0)===$auditFirst,'audit reads do not shift page');
check($patients->auditHistory($auditOwner,$auditId,53)===['items'=>[],'hasMore'=>false],'audit page beyond end');
$stage='patient pagination';
$pageOwner='smoke_fixture_pagination';
$expectedIds=[];
for($i=0;$i<101;$i++){
 $expectedIds[]=$patients->create($pageOwner,\OCA\NextcloudPatients\Service\PatientData::validate(['givenName'=>'Synthetic '.$i,'familyName'=>'Page']));
}
$page1=$patients->list($pageOwner,0);
$page2=$patients->list($pageOwner,100);
check(count($page1)===100,'first patient page limit');
check(count($page2)===1,'last patient page remainder');
check($patients->list($pageOwner,101)===[],'patient page after last record');
$actualIds=array_merge(array_column($page1,'id'),array_column($page2,'id'));
check(count(array_unique($actualIds))===101,'patient pages contain no duplicates');
sort($actualIds);sort($expectedIds);
check($actualIds===$expectedIds,'patient pages contain all persisted records');
check($patients->list($pageOwner,0)===$page1,'stable first patient page');
check($patients->list($pageOwner,100)===$page2,'stable last patient page');
check(count($patients->list($pageOwner,99))===2,'patient boundary offset');
check(count($patients->list($pageOwner,1))===100,'patient page starting at second row');
check(array_column(array_slice($page1,1),'id')===array_column(array_slice($patients->list($pageOwner,1),0,99),'id'),'overlapping page order consistent');
$stage='catalogue lifecycle';
$exercises=new \OCA\NextcloudPhysiotherapy\Service\ExerciseStore($db);
$exercise=\OCA\NextcloudPhysiotherapy\Service\ExerciseData::validate(['title'=>'Synthetic exercise','category'=>'fitness']);
$eid=$exercises->create($uid,$exercise);
$catalogue=$exercises->list($uid);
check(count($catalogue)===1&&$catalogue[0]['id']===$eid&&$catalogue[0]['editable']===true,'create and read exercise');
$otherExercise=$exercises->create($other,$exercise);
check(array_column($exercises->list($other),'id')===[$otherExercise],'second catalogue isolated');
check(!$exercises->update($eid,$other,$exercise)&&!$exercises->delete($eid,$other)&&!$exercises->share($eid,$other,$other),'foreign exercise changes denied');
$exercise['title']='Synthetic updated exercise';
check($exercises->update($eid,$uid,$exercise),'update exercise');
$catalogue=$exercises->list($uid);
check($catalogue[0]['title']===$exercise['title'],'persist exercise update');
$recipient='smoke_fixture_recipient';
check($exercises->share($eid,$uid,$recipient),'share synthetic exercise');
check($exercises->share($eid,$uid,$recipient),'repeat exercise share succeeds');
check(count($exercises->list($recipient))===1,'repeat share creates no duplicate');
check(!$exercises->revoke($eid,$other,$recipient),'foreign exercise revocation denied');
$shared=$exercises->list($recipient);
check(count($shared)===1&&$shared[0]['id']===$eid&&$shared[0]['editable']===false,'read shared exercise');
check($exercises->revoke($eid,$uid,$recipient),'revoke synthetic exercise');
check($exercises->list($recipient)===[],'confirm revocation');
check($exercises->revoke($eid,$uid,$recipient),'repeat exercise revocation succeeds');
check($exercises->list($recipient)===[],'repeat revocation leaves list empty');
$stage='plan lifecycle';
$plans=new \OCA\NextcloudPhysiotherapy\Service\PlanStore($db);
$plan=\OCA\NextcloudPhysiotherapy\Service\PlanData::validate(['title'=>'Synthetic plan','items'=>[['exerciseId'=>$eid]]],$catalogue);
$pid=$plans->create($uid,$plan);
$saved=$plans->find($uid,$pid);
check($saved!==null&&$saved['data']===$plan&&$saved['revision']===1,'create and read plan');
$rows=$plans->list($uid);
check(count($rows)===1&&$rows[0]['id']===$pid,'list plan');
$otherPlan=$plans->create($other,\OCA\NextcloudPhysiotherapy\Service\PlanData::validate(['title'=>'Other synthetic plan','items'=>[['exerciseId'=>$otherExercise]]],$exercises->list($other)));
check(array_column($plans->list($other),'id')===[$otherPlan]&&$plans->find($other,$pid)===null,'second plan list and lookup isolated');
check(!$plans->update($other,$pid,$plan,1)&&!$plans->delete($other,$pid),'foreign plan changes denied');
$plan['title']='Updated synthetic plan';
check($plans->update($uid,$pid,$plan,1),'update plan');
check(!$plans->update($uid,$pid,array_replace($plan,['title'=>'Stale fixture']),1),'reject stale plan update');
$saved=$plans->find($uid,$pid);
check($saved!==null&&$saved['revision']===2&&$saved['data']===$plan,'persist plan revision');
$stage='chart program revision history';
$chartPlan=$plans->create($uid,$plan);
$references=['visit'=>['id'=>$result['id'],'kind'=>'visit','date'=>'2020-01-01']];
$plans->recordVersion($uid,$id,$chartPlan,1,array_merge($plan,['references'=>$references]));
check($plans->chartPatient($uid,$chartPlan)===$id,'chart program patient link');
check($plans->chartPatient($other,$chartPlan)===null,'foreign chart link hidden');
check(isset($plans->chartPrograms($uid)[$chartPlan])&&!isset($plans->chartPrograms($other)[$chartPlan]),'chart program ownership isolated');
$changed=array_replace($plan,['title'=>'Chart revision two']);
check($plans->update($uid,$chartPlan,$changed,1),'chart revision update');
check(!$plans->update($uid,$chartPlan,$plan,1),'stale chart revision rejected');
check(!$plans->update($other,$chartPlan,$plan,2),'foreign chart revision rejected');
$readChartHistory=static function()use($db,$uid,$chartPlan):array{
 $q=$db->getQueryBuilder();
 $q->select('patient_id','revision','payload')->from('physio_chart_plans')
  ->where($q->expr()->eq('owner',$q->createNamedParameter($uid)))
  ->andWhere($q->expr()->eq('plan_id',$q->createNamedParameter($chartPlan)))
  ->orderBy('revision','ASC');
 $r=$q->executeQuery();$rows=[];
 try{while($row=$r->fetch(\PDO::FETCH_ASSOC))$rows[]=$row;}finally{$r->closeCursor();}
 return $rows;
};
$chartHistory=$readChartHistory();
check(array_map('intval',array_column($chartHistory,'revision'))===[1,2],'exact chart revisions without rejected writes');
check(array_column($chartHistory,'patient_id')===[$id,$id],'chart revisions retain patient');
check(json_decode($chartHistory[0]['payload'],true,512,JSON_THROW_ON_ERROR)===array_merge($plan,['references'=>$references]),'original chart snapshot immutable');
check(json_decode($chartHistory[1]['payload'],true,512,JSON_THROW_ON_ERROR)===array_merge($changed,['references'=>$references]),'new chart snapshot retains clinical references');
check($plans->delete($uid,$chartPlan),'delete active chart program');
check(!isset($plans->chartPrograms($uid)[$chartPlan]),'deleted chart program absent from active list');
check($readChartHistory()===$chartHistory,'chart history retained after deletion');
$stage='owner publication preview';
$previewService=new \OCA\NextcloudPhysiotherapy\Service\PublicPlanPreview($plans);
$review=$previewService->prepare($uid,$pid,2);
check($review['requiresReview']===true&&$review['revision']===2,'current owner review prepared');
check(array_keys($review['plan'])===['title','items'],'review contains only intended plan fields');
check($review['plan']['title']===$plan['title'],'review retains saved title');
check(!array_key_exists('exerciseId',$review['plan']['items'][0])&&!array_key_exists('notes',$review['plan']['items'][0]),'review omits private item fields');
foreach([[$recipient,$pid,2],[$uid,$pid,1],[$uid,str_repeat('f',32),2]] as [$reviewOwner,$reviewId,$reviewRevision]){
 $denied=false;
 try{$previewService->prepare($reviewOwner,$reviewId,$reviewRevision);}catch(\InvalidArgumentException $e){$denied=true;}
 check($denied,'unavailable owner review denied');
}
$stage='native Files handout export';
$admin=$accountDirectory->get('smoke_admin');
check($admin!==null&&$admin->isEnabled(),'disposable export account exists');
$nativePid=$plans->create('smoke_admin',$plan);
$nativeReview=$previewService->prepare('smoke_admin',$nativePid,1);
$rootFolder=\OCP\Server::get(\OCP\Files\IRootFolder::class);
$export=new \OCA\NextcloudPhysiotherapy\Service\PublicPlanFileExport($previewService,$rootFolder,$session);
$node=null;
try{
 $session->setUser($admin);
 $savedFile=$export->saveText('smoke_admin',$nativePid,1,$nativeReview['reviewDigest'],true);
 check($savedFile['shared']===false&&$savedFile['revision']===1,'native export creates no share');
 $node=$rootFolder->getUserFolder('smoke_admin')->get($savedFile['name']);
 check($node->getContent()===$nativeReview['text'],'native Files content matches reviewed bytes');
 check(!str_contains($node->getContent(),$eid),'native file excludes internal exercise reference');
}finally{
 try{if($node!==null)$node->delete();}finally{$session->setUser(null);$plans->delete('smoke_admin',$nativePid);}
}
$stage='active chart programs';
$chartOwner='smoke_admin';
$chartPatient=$patients->create($chartOwner,$data);
$chartPlan=$plans->create($chartOwner,$plan);
$plans->recordVersion($chartOwner,$chartPatient,$chartPlan,1,$plan);
$links=new \OCA\NextcloudPhysiotherapy\Service\PatientPlanLinkStore($db,\OCP\Server::get(\OCP\App\IAppManager::class),$session,$plans);
try{
 $session->setUser($admin);
 $active=$links->activePrograms($chartOwner,$chartPatient);
 check(count($active['items'])===1&&!$active['hasMore'],'active chart program listed');
 check($active['items'][0]['id']===$chartPlan&&$active['items'][0]['revision']===1,'active chart identity and revision');
 check($links->activePrograms($chartOwner,$id)['items']===[],'foreign patient programs hidden');
 check($links->activePrograms($chartOwner,$chartPatient,1)['items']===[],'active chart offset respected');
 $updated=array_replace($plan,['title'=>'Updated chart fixture']);
 check($plans->update($chartOwner,$chartPlan,$updated,1),'update active chart program');
 $active=$links->activePrograms($chartOwner,$chartPatient);
 check($active['items'][0]['title']===$updated['title']&&$active['items'][0]['revision']===2,'active chart shows current revision');
 check($patients->change($chartOwner,$chartPatient,1,null,true),'archive chart patient');
 check($links->activePrograms($chartOwner,$chartPatient)['items']===[],'archived patient programs hidden');
 check($patients->restore($chartOwner,$chartPatient,2),'restore chart patient');
 check(count($links->activePrograms($chartOwner,$chartPatient)['items'])===1,'restored patient programs visible');
 check($plans->delete($chartOwner,$chartPlan),'delete chart program');
 check($links->activePrograms($chartOwner,$chartPatient)['items']===[],'deleted chart program hidden');
}finally{$session->setUser(null);}
$stage='stable plan ordering';
$orderingOwner='smoke_plan_order';
for($i=0;$i<12;$i++)$plans->create($orderingOwner,$plan);
$ordered=$plans->list($orderingOwner);
check(count($ordered)===12,'all ordering fixtures persisted');
$sorted=$ordered;
usort($sorted,static fn($a,$b)=>($b['updatedAt']<=>$a['updatedAt'])?:strcmp($a['id'],$b['id']));
check($ordered===$sorted,'plan list uses deterministic timestamp and ID order');
check($plans->list($orderingOwner)===$ordered,'plan list repeat order stable');
$stage='plan grant lifecycle';
$grants=new \OCA\NextcloudPhysiotherapy\Service\PlanShareStore($db,$plans);
check($grants->create($uid,$pid,$recipient,1,1)===null,'reject stale grant revision');
check($grants->outgoing($uid,$pid)===[],'no grant persisted after stale revision');
$grant=$grants->create($uid,$pid,$recipient,1,2);
check($grant!==null,'create plan grant');
check($grants->create($other,$pid,$recipient,1,2)===null&&$grants->outgoing($other,$pid)===[],'foreign plan grants denied');
check($grants->incoming($other,0)['items']===[]&&$grants->read($other,$grant['id'])===null&&!$grants->revoke($other,$grant['id']),'foreign grant hidden and protected');
$read=$grants->read($recipient,$grant['id']);
check($read!==null&&$read['plan']['title']===$plan['title']&&$read['revision']===2,'read plan grant');
check(count($grants->incoming($recipient,0)['items'])===1&&count($grants->outgoing($uid,$pid))===1,'list plan grants');
$newTitle='Third synthetic plan';
$plan['title']=$newTitle;
check($plans->update($uid,$pid,$plan,2),'update after sharing');
$oldGrant=$grants->read($recipient,$grant['id']);
check($oldGrant!==null&&$oldGrant['revision']===2,'shared revision is immutable');
check($oldGrant['plan']['title']==='Updated synthetic plan','shared title is immutable');
$latestGrant=$grants->create($uid,$pid,$recipient,1,3);
check($latestGrant!==null&&$latestGrant['id']!==$grant['id'],'new revision creates new grant');
$latestRead=$grants->read($recipient,$latestGrant['id']);
check($latestRead!==null&&$latestRead['plan']['title']===$newTitle,'new grant contains updated title');
check($latestRead['revision']===3,'new grant contains updated revision');
check(count($grants->outgoing($uid,$pid))===2,'two independent grants listed');
check($grants->revoke($uid,$latestGrant['id']),'revoke latest grant separately');
check($grants->read($recipient,$latestGrant['id'])===null,'latest grant removed');
check($grants->read($recipient,$grant['id'])!==null,'earlier grant remains available');
check($grants->revoke($uid,$grant['id']),'revoke plan grant');
check($grants->read($recipient,$grant['id'])===null,'confirm plan grant revocation');
check(!$grants->revoke($uid,$grant['id']),'revocation of absent grant returns false');
$stage='plan deletion lifecycle';
$remainingGrant=$grants->create($uid,$pid,$recipient,1,3);
check($remainingGrant!==null,'create grant before deleting plan');
check(count($grants->outgoing($uid,$pid))===1,'grant present before deletion');
check($plans->delete($uid,$pid)&&$plans->list($uid)===[],'delete synthetic plan');
check($grants->outgoing($uid,$pid)===[],'delete removes associated grants');
check($grants->incoming($recipient,0)['items']===[],'deleted plan absent from incoming list');
check($grants->read($recipient,$remainingGrant['id'])===null,'deleted plan snapshot unavailable');
check(!$plans->delete($uid,$pid),'repeated plan deletion returns false');
check($exercises->delete($eid,$uid)&&$exercises->list($uid)===[],'delete synthetic exercise');
check($plans->find($other,$otherPlan)!==null&&$exercises->owns($otherExercise,$other),'second owner records survive deletion');
$completed=true;
echo "PASS disposable full database lifecycle\n";
}catch(\Throwable $e){
 fwrite(STDERR,"Fixture error at ".$stage.": ".get_class($e).": ".$e->getMessage()."\n");
 exit(1);
}
