<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;

use OCA\NextcloudPhysiotherapy\Service\TherapySessionData;
use OCP\IDBConnection;

final class SessionResult {
 public function __construct(private IDBConnection $db){}

 public function find(string $uid,string $patient,string $session):array {
  $q=$this->db->getQueryBuilder();
  $q->select('s.id','s.payload','s.created_at','s.revision','l.plan_id')
   ->from('physio_patient_plan_links','l')
   ->innerJoin('l','physio_sessions','s',$q->expr()->andX(
    $q->expr()->eq('s.plan_id','l.grant_id'),
    $q->expr()->eq('s.owner','l.recipient'),
    $q->expr()->gte('s.created_at','l.created_at')))
   ->where($q->expr()->eq('l.owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('l.patient_id',$q->createNamedParameter($patient)))
   ->andWhere($q->expr()->eq('s.id',$q->createNamedParameter($session)));
  $r=$q->executeQuery();
  try{$row=$r->fetch(\PDO::FETCH_ASSOC);}finally{$r->closeCursor();}
  if(!$row)throw new \DomainException('Session unavailable');
  return $row;
 }

 public static function snapshot(array $row):array {
  $input=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);
  $count=$input['plannedCount']??null;
  if(!is_int($count)||$count<1||$count>100)throw new \InvalidArgumentException();
  // Validate indices against the original session length even if the plan has changed.
  $items=[];
  if(!is_array($input['items']??null))throw new \InvalidArgumentException();
  foreach($input['items'] as $item){
   $index=$item['index']??null;
   if(!is_int($index)||$index<0||$index>=$count||!is_string($item['exerciseId']??null))throw new \InvalidArgumentException();
   $items[$index]=['exerciseId'=>$item['exerciseId']];
  }
  $session=TherapySessionData::validate($input,['items'=>array_replace(array_fill(0,$count,[]),$items)],(int)$row['revision']);
  $done=count(array_filter($session['items'],static fn($i)=>$i['completed']));
  $status=$session['status']==='completed'?'ukończona':'przerwana';
  $entry=MedicalEntryData::validate([
   'kind'=>'result','eventDate'=>gmdate('Y-m-d',(int)$row['created_at']),
   'body'=>'Relacja pacjenta z sesji terapii. Data zgłoszenia w UTC.',
   'details'=>['testName'=>'Sesja terapii domowej','resultSummary'=>
    'Sesja '.$status.'. Ukończone ćwiczenia '.$done.'/'.$count.'. Ból przed i po: '.
    ($session['painBefore']??'—').' / '.($session['painAfter']??'—').'.'],
  ]);
  $entry['therapySession']=['id'=>$row['id'],'planId'=>$row['plan_id'],'reportedAt'=>(int)$row['created_at']]+$session;
  return $entry;
 }
}
