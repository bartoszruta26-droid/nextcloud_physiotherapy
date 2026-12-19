<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\IDBConnection;
use OCP\App\IAppManager;
final class PatientPlanLinkStore {
 public function __construct(private IDBConnection $db,private IAppManager $apps,private \OCP\IUserSession $session,private PlanStore $plans){}
 private function check(string $uid,string ...$ids):void {
  foreach($ids as $id)if(!PlanShareData::validId($id))throw new \InvalidArgumentException('Invalid identifier');
  $user=$this->session->getUser();
  if(!$user||$user->getUID()!==$uid||!$this->apps->isEnabledForUser('nextcloud_patients',$user))throw new \DomainException('Patients unavailable');
 }
 private function entry(string $uid,string $patient,string $id,array $kinds):array {
  if(!PlanShareData::validId($id))throw new \InvalidArgumentException();
  $q=$this->db->getQueryBuilder();
  $q->select('payload')->from('physio_medical_entries')
   ->where($q->expr()->eq('patient_id',$q->createNamedParameter($patient)))
   ->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('id',$q->createNamedParameter($id)));
  $r=$q->executeQuery();
  try{$row=$r->fetch(\PDO::FETCH_ASSOC);}finally{$r->closeCursor();}
  if(!$row)throw new \DomainException('Unavailable');
  $data=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);
  if(!in_array($data['kind'],$kinds,true))throw new \DomainException('Unavailable');
  return ['id'=>$id,'kind'=>$data['kind'],'date'=>$data['eventDate']];
 }
 private function rejectCorrected(string $uid,string $patient,array $references):void {
  if(!$references)return;
  $targets=array_fill_keys(array_column($references,'id'),true);
  $q=$this->db->getQueryBuilder();
  $q->select('payload')->from('physio_medical_entries')
   ->where($q->expr()->eq('patient_id',$q->createNamedParameter($patient)))
   ->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)));
  $r=$q->executeQuery();
  try{
   while($row=$r->fetch(\PDO::FETCH_ASSOC)){
    $entry=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);
    if($entry['kind']==='correction'&&isset($targets[$entry['corrects']]))throw new \DomainException('Unavailable');
   }
  }finally{$r->closeCursor();}
 }
 public function start(string $uid,string $patient,string $source,int $revision,string $title,string $visitId,string $resultId,array $resultIds=[]):string {
  $this->check($uid,$patient,$source);
  if(!array_is_list($resultIds)||count($resultIds)>12)throw new \InvalidArgumentException();
  if($resultId!=='')array_unshift($resultIds,$resultId);
  $seen=[];
  foreach($resultIds as $value){
   if(!is_string($value)||!PlanShareData::validId($value)||isset($seen[$value]))throw new \InvalidArgumentException();
   $seen[$value]=true;
  }
  if(count($seen)>12)throw new \InvalidArgumentException();
  $title=PlanData::text($title,160);
  if($title==='')throw new \InvalidArgumentException('Title required');
  $this->db->beginTransaction();
  try {
   $q=$this->db->getQueryBuilder();
   $q->select('id')->from('physio_patients')
    ->where($q->expr()->eq('owner',$q->createNamedParameter($uid)))
    ->andWhere($q->expr()->eq('id',$q->createNamedParameter($patient)))
    ->andWhere($q->expr()->eq('archived',$q->createNamedParameter(0)));
   $r=$q->executeQuery();
   try{$active=$r->fetch(\PDO::FETCH_ASSOC);}finally{$r->closeCursor();}
   if(!$active)throw new \DomainException('Unavailable');
   $template=$this->plans->find($uid,$source);
   if(!$template||$template['revision']!==$revision)throw new \DomainException('Unavailable');
   $items=$template['data']['items'];
   foreach($items as &$item)$item['notes']='';
   unset($item);
   $data=['title'=>$title,'description'=>'','items'=>$items];
   $id=$this->plans->create($uid,$data);
   $data['references']=[];
   if($visitId!=='')$data['references'][]=$this->entry($uid,$patient,$visitId,['visit']);
   foreach($resultIds as $result)$data['references'][]=$this->entry($uid,$patient,$result,['neurology','assessment','examination','measurement','functional_scale','result']);
   $this->rejectCorrected($uid,$patient,$data['references']);
   $this->plans->recordVersion($uid,$patient,$id,1,$data);
   $this->db->commit();
   return $id;
  }catch(\Throwable $e){$this->db->rollBack();throw $e;}
 }
 public function activePrograms(string $uid,string $patient,int $offset=0):array {
  $this->check($uid,$patient);
  if($offset<0||$offset>100000)throw new \InvalidArgumentException('Invalid offset');
  $q=$this->db->getQueryBuilder();
  $q->select('p.id','p.payload','p.revision','p.updated_at')->from('physio_chart_plans','h')
   ->innerJoin('h','physio_plans','p',$q->expr()->andX($q->expr()->eq('p.owner','h.owner'),$q->expr()->eq('p.id','h.plan_id')))
   ->innerJoin('h','physio_patients','c',$q->expr()->andX($q->expr()->eq('c.owner','h.owner'),$q->expr()->eq('c.id','h.patient_id')))
   ->where($q->expr()->eq('h.owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('h.patient_id',$q->createNamedParameter($patient)))
   ->andWhere($q->expr()->eq('h.revision',$q->createNamedParameter(1)))
   ->andWhere($q->expr()->eq('c.archived',$q->createNamedParameter(0)))
   ->orderBy('p.updated_at','DESC')->addOrderBy('p.id','ASC')->setFirstResult($offset)->setMaxResults(51);
  $r=$q->executeQuery();$rows=[];
  try{while($row=$r->fetch(\PDO::FETCH_ASSOC)){
   $data=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);
   $rows[]=['id'=>$row['id'],'title'=>$data['title'],'revision'=>(int)$row['revision'],'updatedAt'=>(int)$row['updated_at'],'exerciseCount'=>count($data['items'])];
  }}finally{$r->closeCursor();}
  return ['items'=>array_slice($rows,0,50),'hasMore'=>count($rows)>50];
 }
 public function history(string $uid,string $patient,int $offset):array {
  $this->check($uid,$patient);
  if($offset<0||$offset>100000)throw new \InvalidArgumentException();
  $q=$this->db->getQueryBuilder();
  $q->select('h.plan_id','h.revision','h.payload','h.created_at')->from('physio_chart_plans','h')
   ->innerJoin('h','physio_patients','c',$q->expr()->andX($q->expr()->eq('c.owner','h.owner'),$q->expr()->eq('c.id','h.patient_id')))
   ->where($q->expr()->eq('h.owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('h.patient_id',$q->createNamedParameter($patient)))
   ->orderBy('h.created_at','DESC')->addOrderBy('h.plan_id','ASC')->addOrderBy('h.revision','DESC')
   ->setFirstResult($offset)->setMaxResults(51);
  $rows=[];$r=$q->executeQuery();
  try{while($row=$r->fetch(\PDO::FETCH_ASSOC)){
   $row['plan']=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);
   unset($row['payload']);$rows[]=$row;
  }}finally{$r->closeCursor();}
  return ['items'=>array_slice($rows,0,50),'hasMore'=>count($rows)>50];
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
  $origin=$this->plans->chartPatient($uid,$row['plan_id']);
  if($origin!==null&&$origin!==$patient)throw new \DomainException('Link unavailable');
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
 private function sessionQuery(string $uid,string $patient):\OCP\DB\QueryBuilder\IQueryBuilder {
  $this->check($uid,$patient);
  $q=$this->db->getQueryBuilder();
  $q->from('physio_patient_plan_links','l')
   ->innerJoin('l','physio_patients','c',$q->expr()->andX($q->expr()->eq('c.id','l.patient_id'),$q->expr()->eq('c.owner','l.owner')))
   ->innerJoin('l','physio_sessions','s',$q->expr()->andX($q->expr()->eq('s.plan_id','l.grant_id'),$q->expr()->eq('s.owner','l.recipient'),$q->expr()->gte('s.created_at','l.created_at')))
   ->where($q->expr()->eq('l.patient_id',$q->createNamedParameter($patient)))
   ->andWhere($q->expr()->eq('c.owner',$q->createNamedParameter($uid)));
  return $q;
 }
 public function report(string $uid,string $patient,string $period,string $date,string $zone):array {
  $range=new PatientPeriodReport($period,$date,$zone);
  $q=$this->sessionQuery($uid,$patient);
  $q->select('s.payload','s.created_at')
   ->andWhere($q->expr()->gte('s.created_at',$q->createNamedParameter($range->from())))
   ->andWhere($q->expr()->lt('s.created_at',$q->createNamedParameter($range->until())));
  $r=$q->executeQuery();
  try{
   $rows=(static function()use($r){while($row=$r->fetch(\PDO::FETCH_ASSOC))yield $row;})();
   return $range->summarize($rows);
  }finally{$r->closeCursor();}
 }
 public function sessions(string $uid,string $patient,int $offset=0):array {
  if($offset<0||$offset>100000)throw new \InvalidArgumentException('Invalid offset');
  $q=$this->sessionQuery($uid,$patient);
  $q->select('s.id','s.payload','s.created_at','s.revision','l.plan_id')
   ->orderBy('s.created_at','DESC')->addOrderBy('s.id','DESC')->setFirstResult($offset)->setMaxResults(51);
  $r=$q->executeQuery();$rows=[];
  try{while($row=$r->fetch(\PDO::FETCH_ASSOC))$rows[]=['id'=>$row['id'],'planId'=>$row['plan_id'],'createdAt'=>(int)$row['created_at'],'revision'=>(int)$row['revision'],'session'=>json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR)];}finally{$r->closeCursor();}
  return ['items'=>array_slice($rows,0,50),'hasMore'=>count($rows)>50];
 }
}
