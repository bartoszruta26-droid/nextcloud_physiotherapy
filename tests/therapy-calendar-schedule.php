<?php
declare(strict_types=1);
require __DIR__.'/../lib/Service/TherapyCalendarSchedule.php';
use OCA\NextcloudPhysiotherapy\Service\TherapyCalendarSchedule as S;
function check(bool $ok):void{if(!$ok)throw new RuntimeException('Calendar assertion failed');}
$t=(new DateTimeImmutable('2026-03-23 09:00:00',new DateTimeZone('Europe/Warsaw')))->getTimestamp();
$rows=S::expand(['kind'=>'visit','start'=>$t,'end'=>$t+3600,'timezone'=>'Europe/Warsaw','count'=>2]);
check(count($rows)===2);
check($rows[1]['start']-$rows[0]['start']===7*86400-3600);
check(count(S::conflicts($rows,[['kind'=>'visit','start'=>$t+1800,'end'=>$t+5400,'id'=>'a']]))===1);
check(S::conflicts($rows,[['kind'=>'visit','start'=>$t+3600,'end'=>$t+7200]])===[]);
check(S::conflicts($rows,[['kind'=>'home','start'=>$t,'end'=>$t+3600]])===[]);
check(S::conflicts($rows,[['kind'=>'visit','start'=>$t,'end'=>$t+3600,'cancelled'=>true]])===[]);
echo "Calendar schedule tests passed\n";
