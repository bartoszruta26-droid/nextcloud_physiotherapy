<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;

final class NeurologicalHistory {
 public static function summarize(iterable $entries):array {
  $events=[];$excluded=[];$count=0;
  foreach($entries as $entry){
   if(++$count>MeasurementHistory::LIMIT)return ['complete'=>false,'series'=>[]];
   if($entry['kind']==='correction')$excluded[$entry['corrects']]=true;
   if($entry['kind']==='neurology')$events[$entry['id']]=$entry;
  }
  $series=[];
  foreach(array_diff_key($events,$excluded) as $entry){
   foreach($entry['details']['observations'] as $row){
    $key=NeurologicalExam::key($row);
    if(!isset($series[$key]))$series[$key]=array_intersect_key($row,array_flip(['category','region','method','structure']))+['points'=>[]];
    $series[$key]['points'][]=['date'=>$entry['eventDate'],'sequence'=>$entry['sequence'],
      'left'=>$row['left'],'right'=>$row['right'],'central'=>$row['central']];
   }
  }
  foreach($series as &$group){
   usort($group['points'],static fn($a,$b)=>strcmp($a['date'],$b['date'])?:($a['sequence']<=>$b['sequence']));
  }
  unset($group);
  return ['complete'=>true,'series'=>array_values($series)];
 }
}
