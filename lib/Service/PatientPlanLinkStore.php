<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\IDBConnection;
use OCP\App\IAppManager;
final class PatientPlanLinkStore {
 public function __construct(private IDBConnection $db,private IAppManager $apps,private \OCP\IUserSession $session){}
 private function check(string $uid,string ...$ids):void {
  foreach($ids as $id)if(!PlanShareData::validId($id))throw new \InvalidArgumentException('Invalid identifier');
  $user=$this->session->getUser();
  if(!$user||$user->getUID()!==$uid||!$this->apps->isEnabledForUser('nextcloud_patients',$user))throw new \DomainException('Patients unavailable');
 }
 public function link(string $uid,string $patient,string $grant,string $confirmedRecipient):void {
  $this->check($uid,$patient,$grant);
  $q=$this->db->getQueryBuilder();
  $q->select('g.plan_id','g.recipient')->from('physio_plan_grants','g')
   ->innerJoin('g','physio_plans','p',$q->expr()->andX($q->expr()->eq('p.id','g.plan_id'),$q->expr()->eq('p.owner','g.owner')))
   ->innerJoin('g','physio_patients','c',$q->expr()->eq('c.owner','g.owner'))
   ->where($q->expr()->eq('g.id',$q->createNamedParameter($grant)))
   ->andWhere($q->expr()->eq('g.owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('c.id',$q->createNamedParameter($patient)))
   ->andWhere($q->expr()->eq('c.archived',$q->createNamedParameter(0)))
   ->andWhere($q->expr()->eq('g.recipient',$q->createNamedParameter($confirmedRecipient)))
   ->andWhere($q->expr()->gt('g.expires_at',$q->createNamedParameter(time())));
  $r=$q->executeQuery();try{$row=$r->fetch(\PDO::FETCH_ASSOC);}finally{$r->closeCursor();}
  if(!$row)throw new \DomainException('Link unavailable');
  $q=$this->db->getQueryBuilder();
  $q->insert('physio_patient_plan_links')->values(array_map(fn($v)=>$q->createNamedParameter($v),['grant_id'=>$grant,'patient_id'=>$patient,'owner'=>$uid,'recipient'=>$row['recipient'],'plan_id'=>$row['plan_id'],'created_at'=>time()]))->executeStatement();
 }
 public function list(string $uid,string $patient,int $offset=0):array {
  $this->check($uid,$patient);
  if($offset<0||$offset>100000)throw new \InvalidArgumentException('Invalid offset');
  $q=$this->db->getQueryBuilder();
  $q->select('l.grant_id','l.plan_id','l.created_at')->from('physio_patient_plan_links','l')
   ->innerJoin('l','physio_patients','c',$q->expr()->andX($q->expr()->eq('c.id','l.patient_id'),$q->expr()->eq('c.owner','l.owner')))
   ->where($q->expr()->eq('l.patient_id',$q->createNamedParameter($patient)))
   ->andWhere($q->expr()->eq('l.owner',$q->createNamedParameter($uid)))
   ->orderBy('l.created_at','DESC')->addOrderBy('l.grant_id','ASC')->setFirstResult($offset)->setMaxResults(51);
  $r=$q->executeQuery();$rows=[];try{while($row=$r->fetch(\PDO::FETCH_ASSOC))$rows[]=$row;}finally{$r->closeCursor();}
  return ['items'=>array_slice($rows,0,50),'hasMore'=>count($rows)>50];
 }
 public function sessions(string $uid,string $patient,int $offset=0):array {
  $this->check($uid,$patient);
  if($offset<0||$offset>100000)throw new \InvalidArgumentException('Invalid offset');
  $q=$this->db->getQueryBuilder();
  $q->select('s.id','s.payload','s.created_at','s.revision','l.plan_id')->from('physio_patient_plan_links','l')
   ->innerJoin('l','physio_patients','c',$q->expr()->andX($q->expr()->eq('c.id','l.patient_id'),$q->expr()->eq('c.owner','l.owner')))
   ->innerJoin('l','physio_sessions','s',$q->expr()->andX($q->expr()->eq('s.plan_id','l.grant_id'),$q->expr()->eq('s.owner','l.recipient'),$q->expr()->gte('s.created_at','l.created_at')))
   ->where($q->expr()->eq('l.patient_id',$q->createNamedParameter($patient)))
   ->andWhere($q->expr()->eq('c.owner',$q->createNamedParameter($uid)))
   ->orderBy('s.created_at','DESC')->addOrderBy('s.id','DESC')->setFirstResult($offset)->setMaxResults(51);
  $r=$q->executeQuery();$rows=[];
  try{while($row=$r->fetch(\PDO::FETCH_ASSOC))$rows[]=['id'=>$row['id'],'planId'=>$row['plan_id'],'createdAt'=>(int)$row['created_at'],'revision'=>(int)$row['revision'],'session'=>json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR)];}finally{$r->closeCursor();}
  return ['items'=>array_slice($rows,0,50),'hasMore'=>count($rows)>50];
 }
}
