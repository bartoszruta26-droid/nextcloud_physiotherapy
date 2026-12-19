<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;
use OCP\IDBConnection;
use OCP\IUserManager;
use OCP\IGroupManager;
use OCP\DB\QueryBuilder\IQueryBuilder;

final class TeamGrantStore {
 public function __construct(private IDBConnection $db,private Access $access,private IUserManager $users,private IGroupManager $groups){}
 private function validate(string $patient,string $grantee,string $category):void {
  if(!preg_match('/\A[a-f0-9]{32}\z/',$patient)||$grantee===''||strlen($grantee)>64||
   !in_array($category,['demographics','medical','measurements','therapy','imaging'],true))
   throw new \InvalidArgumentException('Invalid grant');
 }
 private function owner(string $patient):string {
  $uid=$this->access->uid(Access::MANAGE);
  if($uid===null)throw new \DomainException('Unavailable');
  $q=$this->db->getQueryBuilder();
  $q->select('id')->from('physio_patients')->where($q->expr()->eq('id',$q->createNamedParameter($patient)))
   ->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)));
  $r=$q->executeQuery();
  try{$ok=$r->fetch(\PDO::FETCH_ASSOC)!==false;}finally{$r->closeCursor();}
  if(!$ok)throw new \DomainException('Unavailable');
  return $uid;
 }
 private function remove(string $patient,string $grantee,string $category,string $actor):int {
  $q=$this->db->getQueryBuilder();
  return $q->delete('physio_patient_grants')->where($q->expr()->eq('patient_id',$q->createNamedParameter($patient)))
   ->andWhere($q->expr()->eq('grantee',$q->createNamedParameter($grantee)))
   ->andWhere($q->expr()->eq('category',$q->createNamedParameter($category)))
   ->andWhere($q->expr()->eq('granted_by',$q->createNamedParameter($actor)))->executeStatement();
 }
 private function audit(string $patient,string $actor,string $action):void {
  $q=$this->db->getQueryBuilder();
  $q->insert('physio_patient_audit')->values([
   'id'=>$q->createNamedParameter(bin2hex(random_bytes(16))),
   'actor'=>$q->createNamedParameter($actor),'record_id'=>$q->createNamedParameter($patient),
   'action'=>$q->createNamedParameter($action),'occurred_at'=>$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT)
  ])->executeStatement();
 }
 public function listGrants(string $patient,int $offset=0):array {
  if(!preg_match('/\A[a-f0-9]{32}\z/',$patient)||$offset<0||$offset>100000)
   throw new \InvalidArgumentException('Invalid parameters');
  $actor=$this->owner($patient);
  $q=$this->db->getQueryBuilder();
  $q->select('grantee','category','permission','expires_at')->from('physio_patient_grants')
   ->where($q->expr()->eq('patient_id',$q->createNamedParameter($patient)))
   ->andWhere($q->expr()->eq('granted_by',$q->createNamedParameter($actor)))
   ->orderBy('grantee','ASC')->addOrderBy('category','ASC')->setFirstResult($offset)->setMaxResults(101);
  $r=$q->executeQuery();$rows=[];
  try{while($row=$r->fetch(\PDO::FETCH_ASSOC)){
   $row['expires_at']=(int)$row['expires_at'];$row['expired']=$row['expires_at']<=time();$rows[]=$row;
  }}finally{$r->closeCursor();}
  $more=count($rows)>100;if($more)array_pop($rows);
  return ['grants'=>$rows,'nextOffset'=>$more?$offset+100:null];
 }
 public function grant(string $patient,string $grantee,string $category,string $permission,int $expires):void {
  $this->validate($patient,$grantee,$category);
  if(!in_array($permission,[Access::READ,Access::APPEND],true)||$expires<=time()||$expires>time()+366*86400)
   throw new \InvalidArgumentException('Invalid permission or expiry');
  $this->db->beginTransaction();
  try{
   $actor=$this->owner($patient);
   $user=$this->users->get($grantee);
   if($actor===$grantee||!$user||!$user->isEnabled()||!$this->groups->isInGroup($grantee,'physio-clinicians'))
    throw new \DomainException('Unavailable');
   $this->remove($patient,$grantee,$category,$actor);
   $q=$this->db->getQueryBuilder();
   $q->insert('physio_patient_grants')->values([
    'patient_id'=>$q->createNamedParameter($patient),'grantee'=>$q->createNamedParameter($grantee),
    'category'=>$q->createNamedParameter($category),'permission'=>$q->createNamedParameter($permission),
    'granted_by'=>$q->createNamedParameter($actor),'expires_at'=>$q->createNamedParameter($expires,IQueryBuilder::PARAM_INT)
   ])->executeStatement();
   $this->audit($patient,$actor,'team_grant');
   $this->db->commit();
  }catch(\Throwable $e){$this->db->rollBack();throw $e;}
 }
 /** Transfer responsibility without rewriting historical authorship. */
 public function transfer(string $patient,string $recipient,int $revision):array {
  $this->validate($patient,$recipient,'medical');
  if($revision<0||$revision>=2147483647)throw new \InvalidArgumentException('Invalid revision');
  $this->db->beginTransaction();
  try{
   $actor=$this->owner($patient);
   $user=$this->users->get($recipient);
   if($actor===$recipient||!$user||!$user->isEnabled()||
    !$this->groups->isInGroup($recipient,'physio-clinicians')||
    $this->groups->isInGroup($recipient,'physio-readonly')||
    $this->groups->isInGroup($recipient,'physio-documentation'))
    throw new \DomainException('Unavailable');
   // Ownership transfer must not detach records in other modules.
   // Until a cross-module transfer transaction exists, fail closed.
   throw new \DomainException('Cross-module patient transfer is not yet available');
   $q=$this->db->getQueryBuilder();
   $changed=$q->update('physio_patients')
    ->set('owner',$q->createNamedParameter($recipient))
    ->set('revision',$q->createNamedParameter($revision+1,IQueryBuilder::PARAM_INT))
    ->set('updated_at',$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT))
    ->where($q->expr()->eq('id',$q->createNamedParameter($patient)))
    ->andWhere($q->expr()->eq('owner',$q->createNamedParameter($actor)))
    ->andWhere($q->expr()->eq('revision',$q->createNamedParameter($revision,IQueryBuilder::PARAM_INT)))
    ->andWhere($q->expr()->eq('archived',$q->createNamedParameter(0,IQueryBuilder::PARAM_INT)))
    ->executeStatement();
   if($changed!==1)throw new \DomainException('Unavailable or revision conflict');
   $q=$this->db->getQueryBuilder();
   $q->delete('physio_patient_grants')->where($q->expr()->eq('patient_id',$q->createNamedParameter($patient)))->executeStatement();
   $this->audit($patient,$actor,'team_transfer');
   $this->audit($patient,$recipient,'team_receive');
   $this->db->commit();
   return ['revision'=>$revision+1];
  }catch(\Throwable $e){$this->db->rollBack();throw $e;}
 }
 public function revoke(string $patient,string $grantee,string $category):bool {
  $this->validate($patient,$grantee,$category);
  $this->db->beginTransaction();
  try{
   $actor=$this->owner($patient);
   $changed=$this->remove($patient,$grantee,$category,$actor)>0;
   if($changed)$this->audit($patient,$actor,'team_revoke');
   $this->db->commit();return $changed;
  }catch(\Throwable $e){$this->db->rollBack();throw $e;}
 }
}
