<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\App\IAppManager;
use OCP\IDBConnection;
use OCP\IGroupManager;
use OCP\Share\IManager;

final class ProgramHandoff {
 public function __construct(private IDBConnection $db,private PlanStore $plans,
  private NativeAccountPlanPolicy $policy,private GuestAccessService $accounts,
  private IGroupManager $groups,private IAppManager $apps,private IManager $sharing){}

 private function authorize(string $uid,string $peer):void {
  if($this->policy->authorize($peer,1,time())!==$uid)throw new \DomainException();
  foreach([$uid,$peer] as $id){
   $user=$this->accounts->resolve($id);
   if(!$user||!$this->groups->isInGroup($id,'physio-clinicians')
    ||$this->sharing->sharingDisabledForUser($id)
    ||!$this->apps->isEnabledForUser('nextcloud_patients',$user)
    ||!$this->apps->isEnabledForUser('nextcloud_physiotherapy',$user))throw new \DomainException();
   foreach(['physio-patients-readonly','physio-patients-documentation','physio-readonly','physio-documentation'] as $group)
    if($this->groups->isInGroup($id,$group))throw new \DomainException();
  }
 }
 private function active(string $uid,?string $patient):void {
  if(!$patient||!PlanShareData::validId($patient))throw new \DomainException();
  $q=$this->db->getQueryBuilder();
  $q->select('id')->from('physio_patients')
   ->where($q->expr()->eq('id',$q->createNamedParameter($patient)))
   ->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('archived',$q->createNamedParameter(0)));
  $r=$q->executeQuery();
  try{if(!$r->fetch(\PDO::FETCH_ASSOC))throw new \DomainException();}finally{$r->closeCursor();}
 }
 public function offer(string $uid,string $patient,string $plan,int $revision,string $recipient):string {
  $this->authorize($uid,$recipient);
  $this->active($uid,$patient);
  if(!PlanShareData::validId($plan)||$this->plans->chartPatient($uid,$plan)!==$patient)throw new \DomainException();
  $saved=$this->plans->find($uid,$plan);
  if(!$saved||$saved['revision']!==$revision)throw new \DomainException();
  $code=bin2hex(random_bytes(16));
  $q=$this->db->getQueryBuilder();
  $values=['digest'=>hash('sha256',$code),'sender'=>$uid,'recipient'=>$recipient,'plan_id'=>$plan,
   'revision'=>$revision,'expires_at'=>time()+900,'accepted_at'=>0,'new_plan'=>''];
  $q->insert('physio_handoffs')->values(array_map(fn($v)=>$q->createNamedParameter($v),$values))->executeStatement();
  return $code;
 }
 public function cancel(string $uid,string $plan):void {
  $q=$this->db->getQueryBuilder();
  $q->delete('physio_handoffs')->where($q->expr()->eq('sender',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('plan_id',$q->createNamedParameter($plan)))
   ->andWhere($q->expr()->eq('accepted_at',$q->createNamedParameter(0)))->executeStatement();
 }
 public function accept(string $uid,string $patient,string $sender,string $code):string {
  if(!PlanShareData::validId($code))throw new \DomainException();
  $this->authorize($uid,$sender);
  $digest=hash('sha256',$code);
  $this->db->beginTransaction();
  try{
   $this->active($uid,$patient);
   $q=$this->db->getQueryBuilder();
   $q->update('physio_handoffs')->set('accepted_at',$q->createNamedParameter(time()))
    ->where($q->expr()->eq('digest',$q->createNamedParameter($digest)))
    ->andWhere($q->expr()->eq('sender',$q->createNamedParameter($sender)))
    ->andWhere($q->expr()->eq('recipient',$q->createNamedParameter($uid)))
    ->andWhere($q->expr()->eq('accepted_at',$q->createNamedParameter(0)))
    ->andWhere($q->expr()->gt('expires_at',$q->createNamedParameter(time())));
   if($q->executeStatement()!==1)throw new \DomainException();
   $q=$this->db->getQueryBuilder();
   $q->select('plan_id','revision','sender','recipient')->from('physio_handoffs')
    ->where($q->expr()->eq('digest',$q->createNamedParameter($digest)));
   $r=$q->executeQuery();
   try{$row=$r->fetch(\PDO::FETCH_ASSOC);}finally{$r->closeCursor();}
   if(!$row||$row['sender']!==$sender||$row['recipient']!==$uid)throw new \DomainException();
   $plan=$row['plan_id'];
   $this->active($sender,$this->plans->chartPatient($sender,$plan));
   $saved=$this->plans->find($sender,$plan);
   if(!$saved||$saved['revision']!==(int)$row['revision'])throw new \DomainException();
   $q=$this->db->getQueryBuilder();
   $q->select('id')->from('physio_plan_grants')
    ->where($q->expr()->eq('plan_id',$q->createNamedParameter($plan)))
    ->andWhere($q->expr()->gt('expires_at',$q->createNamedParameter(time())))->setMaxResults(1);
   $r=$q->executeQuery();
   try{if($r->fetch(\PDO::FETCH_ASSOC))throw new \DomainException();}finally{$r->closeCursor();}
   $q=$this->db->getQueryBuilder();
   $q->delete('physio_plans')->where($q->expr()->eq('id',$q->createNamedParameter($plan)))
    ->andWhere($q->expr()->eq('owner',$q->createNamedParameter($sender)))
    ->andWhere($q->expr()->eq('revision',$q->createNamedParameter($saved['revision'])));
   if($q->executeStatement()!==1)throw new \DomainException();
   $data=PlanData::importSnapshot(['format'=>'nextcloud-physiotherapy-plan','version'=>1,'plan'=>$saved['data']]);
   $new=$this->plans->create($uid,$data);
   $this->plans->recordVersion($uid,$patient,$new,1,$data);
   $q=$this->db->getQueryBuilder();
   $q->update('physio_handoffs')->set('new_plan',$q->createNamedParameter($new))
    ->where($q->expr()->eq('digest',$q->createNamedParameter($digest)))->executeStatement();
   $this->db->commit();
   return $new;
  }catch(\Throwable $e){$this->db->rollBack();throw $e;}
 }
}
