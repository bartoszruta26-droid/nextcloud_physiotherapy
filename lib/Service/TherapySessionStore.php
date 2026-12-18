<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\IDBConnection;
use OCP\DB\QueryBuilder\IQueryBuilder;
use InvalidArgumentException;

final class TherapySessionStore {
 public function __construct(private IDBConnection $db,private PlanShareStore $grants,private PatientPlanAccess $patientAccess){}
 public function record(string $uid,string $grantId,int $revision,array $input):?string {
  if(!PlanShareData::validUid($uid)||!PlanShareData::validId($grantId))return null;
  $grant=$this->grants->read($uid,$grantId);
  if($grant===null||$grant['revision']!==$revision)return null;
  $data=TherapySessionData::normalize($input,$grant['plan']['items']);
  $id=bin2hex(random_bytes(16));
  $q=$this->db->getQueryBuilder();
  $q->insert('physio_sessions')->values([
   'id'=>$q->createNamedParameter($id),
   'recipient'=>$q->createNamedParameter($uid),
   'grant_id'=>$q->createNamedParameter($grantId),
   'revision'=>$q->createNamedParameter($revision,IQueryBuilder::PARAM_INT),
   'created_at'=>$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT),
   'payload'=>$q->createNamedParameter(json_encode($data,JSON_THROW_ON_ERROR))
  ])->executeStatement();
  return $id;
 }
 public function history(string $uid,string $grantId,int $from,int $until,int $offset=0):array {
  if(!PlanShareData::validUid($uid)||!PlanShareData::validId($grantId)||$from<0||$until<=$from||$offset<0||$offset>100000)throw new InvalidArgumentException('Invalid history filter');
  $q=$this->db->getQueryBuilder();
  $q->select('id','revision','created_at','payload')->from('physio_sessions')
   ->where($q->expr()->eq('recipient',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('grant_id',$q->createNamedParameter($grantId)))
   ->andWhere($q->expr()->gte('created_at',$q->createNamedParameter($from,IQueryBuilder::PARAM_INT)))
   ->andWhere($q->expr()->lt('created_at',$q->createNamedParameter($until,IQueryBuilder::PARAM_INT)))
   ->orderBy('created_at','DESC')->addOrderBy('id','ASC')->setFirstResult($offset)->setMaxResults(101);
  $r=$q->executeQuery();$rows=[];
  try{while($row=$r->fetch(\PDO::FETCH_ASSOC)){
   $rows[]=array_merge(json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR),['id'=>$row['id'],'revision'=>(int)$row['revision'],'createdAt'=>(int)$row['created_at']]);
  }}finally{$r->closeCursor();}
  return ['items'=>array_slice($rows,0,100),'hasMore'=>count($rows)>100];
 }
 public function report(string $uid,string $grantId,int $from,int $until):array {
  if(!PlanShareData::validUid($uid)||!PlanShareData::validId($grantId)||$from<0||$until<=$from||$until-$from>366*86400)throw new InvalidArgumentException('Invalid report period');
  $q=$this->db->getQueryBuilder();
  $q->select('s.payload','s.created_at')->from('physio_sessions','s')
   ->innerJoin('s','physio_plan_grants','g',$q->expr()->andX($q->expr()->eq('s.grant_id','g.id'),$q->expr()->eq('s.recipient','g.recipient')))
   ->innerJoin('g','physio_plans','p',$q->expr()->andX($q->expr()->eq('p.id','g.plan_id'),$q->expr()->eq('p.owner','g.owner')))
   ->where($q->expr()->eq('g.owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('g.id',$q->createNamedParameter($grantId)))
   ->andWhere($q->expr()->gt('g.expires_at',$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT)))
   ->andWhere($q->expr()->gte('s.created_at',$q->createNamedParameter($from,IQueryBuilder::PARAM_INT)))
   ->andWhere($q->expr()->lt('s.created_at',$q->createNamedParameter($until,IQueryBuilder::PARAM_INT)))
   ->setMaxResults(10001);
  $r=$q->executeQuery();$rows=[];
  try{while($row=$r->fetch(\PDO::FETCH_ASSOC)){
   if(count($rows)>=10000)throw new InvalidArgumentException('Report period contains too many sessions');
   $rows[]=array_merge(json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR),['createdAt'=>(int)$row['created_at']]);
  }}finally{$r->closeCursor();}
  $report=TherapySessionReport::summarize($rows);
  $days=[];
  foreach($rows as $row){$day=gmdate('Y-m-d',$row['createdAt']);$days[$day][]=$row;}
  ksort($days);
  $report['daily']=[];
  foreach($days as $day=>$sessions)$report['daily'][]=['date'=>$day]+TherapySessionReport::summarize($sessions);
  $report['timezone']='UTC';
  return $report;
 }
 /** Aggregate sessions across a patient's owned, currently shared plans. */
 public function patientReport(string $uid,string $patientId,int $from,int $until):?array {
  if(!PlanShareData::validUid($uid)||$from<0||$until<=$from||$until-$from>366*86400)throw new InvalidArgumentException('Invalid report period');
  if(!$this->patientAccess->allows($uid,$patientId))return null;
  $q=$this->db->getQueryBuilder();
  $q->select('s.payload','s.created_at')->from('physio_sessions','s')
   ->innerJoin('s','physio_plan_grants','g',$q->expr()->andX($q->expr()->eq('s.grant_id','g.id'),$q->expr()->eq('s.recipient','g.recipient')))
   ->innerJoin('g','physio_plans','p',$q->expr()->andX($q->expr()->eq('p.id','g.plan_id'),$q->expr()->eq('p.owner','g.owner')))
   ->innerJoin('p','physio_patient_plans','l',$q->expr()->andX($q->expr()->eq('l.plan_id','p.id'),$q->expr()->eq('l.owner','p.owner')))
   ->where($q->expr()->eq('l.owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('l.patient_id',$q->createNamedParameter($patientId)))
   ->andWhere($q->expr()->gt('g.expires_at',$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT)))
   ->andWhere($q->expr()->gte('s.created_at',$q->createNamedParameter($from,IQueryBuilder::PARAM_INT)))
   ->andWhere($q->expr()->lt('s.created_at',$q->createNamedParameter($until,IQueryBuilder::PARAM_INT)))
   ->setMaxResults(10001);
  $r=$q->executeQuery();$rows=[];
  try{while($row=$r->fetch(\PDO::FETCH_ASSOC)){
   if(count($rows)>=10000)throw new InvalidArgumentException('Report period contains too many sessions');
   $rows[]=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);
  }}finally{$r->closeCursor();}
  return TherapySessionReport::summarize($rows);
 }
}
