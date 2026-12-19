<?php
declare(strict_types=1);
use OCA\NextcloudPhysiotherapy\Service\PatientPeriodReport;
require __DIR__.'/../lib/Service/TherapySessionData.php';
require __DIR__.'/../lib/Service/PatientPeriodReport.php';
function checkPeriod(bool $ok):void{if(!$ok)throw new RuntimeException('Unexpected report');}
$week=new PatientPeriodReport('week','2026-03-29','Europe/Warsaw');
checkPeriod($week->until()-$week->from()===167*3600);
$row=static function(int $time,bool $done):array{
 return ['created_at'=>$time,'payload'=>json_encode(['status'=>$done?'completed':'interrupted',
  'plannedCount'=>1,'painBefore'=>4,'painAfter'=>$done?0:null,
  'items'=>[['completed'=>$done,'repetitions'=>$done?10:0,'difficulty'=>$done?0:null]],
  'comment'=>'private'],JSON_THROW_ON_ERROR)];
};
$rows=[$row($week->from()-1,true),$row($week->until(),true),$row($week->until()-1,false)];
for($i=0;$i<55;$i++)$rows[]=$row($week->from()+$i,true);
$r=$week->summarize($rows);
checkPeriod($r['sessions']===56&&$r['completed']===55&&$r['interrupted']===1&&$r['activeDays']===2);
checkPeriod($r['days']['2026-03-23']['completed']===55&&$r['days']['2026-03-29']['interrupted']===1);
checkPeriod($r['repetitions']===550&&$r['repetitionEntries']===56&&$r['difficultyEntries']===55&&$r['meanDifficulty']==0);
checkPeriod($r['pairedPainCount']===55&&$r['meanPainChange']==-4&&!str_contains(json_encode($r),'private'));
$empty=(new PatientPeriodReport('month','2024-02-29','UTC'))->summarize([]);
checkPeriod(count($empty['days'])===29&&$empty['repetitions']===null&&$empty['meanPainChange']===null);
foreach([['month','2025-02-29','UTC'],['week','2026-01-01','invalid'],['day','2026-01-01','UTC']] as $args){
 try{new PatientPeriodReport(...$args);throw new RuntimeException('Invalid period accepted');}
 catch(InvalidArgumentException $expected){}
}
