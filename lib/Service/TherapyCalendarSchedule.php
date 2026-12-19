<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
final class TherapyCalendarSchedule {
 public static function expand(array $input):array {
  $kind=$input['kind']??null;$start=$input['start']??null;$end=$input['end']??null;
  $zone=$input['timezone']??'UTC';$count=$input['count']??1;$interval=$input['intervalWeeks']??1;
  if(!in_array($kind,['visit','home'],true)||!is_int($start)||!is_int($end)||$start<0||$end<=$start||$end-$start>86400||!is_int($count)||$count<1||$count>52||!is_int($interval)||$interval<1||$interval>12||!is_string($zone)||!in_array($zone,\DateTimeZone::listIdentifiers(),true))throw new \InvalidArgumentException('Invalid schedule');
  $tz=new \DateTimeZone($zone);$first=(new \DateTimeImmutable('@'.$start))->setTimezone($tz);
  $rows=[];
  for($i=0;$i<$count;$i++){
   $date=$first->modify('+'.($i*$interval).' weeks');
   $rows[]=['kind'=>$kind,'start'=>$date->getTimestamp(),'end'=>$date->getTimestamp()+$end-$start,'timezone'=>$zone,'occurrence'=>$i];
  }
  return $rows;
 }
 public static function conflicts(array $proposed,array $existing):array {
  $hits=[];
  foreach($proposed as $i=>$a){
   if($a['kind']!=='visit')continue;
   foreach($existing as $b){
    if(($b['kind']??null)!=='visit'||($b['cancelled']??false)===true)continue;
    if($a['start']<$b['end']&&$b['start']<$a['end'])$hits[]=['occurrence'=>$i,'eventId'=>$b['id']??null];
   }
  }
  return $hits;
 }
}
