<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

final class PatientPeriodReport {
 private \DateTimeImmutable $start;
 private \DateTimeImmutable $end;

 public function __construct(string $period,string $date,string $zone){
  if(!in_array($period,['week','month'],true)
   ||!in_array($zone,\DateTimeZone::listIdentifiers(\DateTimeZone::ALL_WITH_BC),true)
   ||!preg_match('/^20\d\d-\d\d-\d\d$/D',$date))throw new \InvalidArgumentException();
  $day=\DateTimeImmutable::createFromFormat('!Y-m-d',$date,new \DateTimeZone($zone));
  if(!$day||$day->format('Y-m-d')!==$date)throw new \InvalidArgumentException();
  $this->start=$day->modify($period==='week'?'monday this week':'first day of this month')->setTime(0,0);
  $this->end=$this->start->modify($period==='week'?'+7 days':'+1 month')->setTime(0,0);
 }
 public function from():int{return $this->start->getTimestamp();}
 public function until():int{return $this->end->getTimestamp();}

 public function summarize(iterable $rows):array {
  $days=[];
  for($d=$this->start;$d<$this->end;$d=$d->modify('+1 day')){
   $days[$d->format('Y-m-d')]=['completed'=>0,'interrupted'=>0];
  }
  $reps=0;$reported=0;$difficulty=0;$ratings=0;
  $sessions=(function()use($rows,&$days,&$reps,&$reported,&$difficulty,&$ratings){
   foreach($rows as $row){
    $time=(int)$row['created_at'];
    if($time<$this->from()||$time>=$this->until())continue;
    $day=$this->start->setTimestamp($time)->format('Y-m-d');
    $s=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);
    $days[$day][$s['status']]++;
    foreach($s['items'] as $item){
     if(isset($item['repetitions'])){$reps+=$item['repetitions'];$reported++;}
     if(isset($item['difficulty'])){$difficulty+=$item['difficulty'];$ratings++;}
    }
    yield $s;
   }
  })();
  $summary=TherapySessionData::summarize($sessions);
  return $summary+['days'=>$days,'zone'=>$this->start->getTimezone()->getName(),
   'activeDays'=>count(array_filter($days,static fn($day)=>array_sum($day)>0)),
   'repetitions'=>$reported?$reps:null,'repetitionEntries'=>$reported,
   'meanDifficulty'=>$ratings?$difficulty/$ratings:null,'difficultyEntries'=>$ratings];
 }
}
