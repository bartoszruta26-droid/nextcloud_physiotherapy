<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;

use OCP\App\IAppManager;
use OCP\IDBConnection;
use OCP\IGroupManager;
use OCP\IUserManager;
use OCP\Share\IManager;

final class ConsultationStore {
 public function __construct(private IDBConnection $db,private IUserManager $users,
  private IGroupManager $groups,private IAppManager $apps,private IManager $sharing,private PatientStore $patients){}

 private function eligible(string $owner,string $recipient,int $days):bool {
  if($owner===$recipient||$recipient===''||strlen($recipient)>64||!$this->sharing->shareApiEnabled())return false;
  $sender=$this->users->get($owner);
  $target=$this->users->get($recipient);
  foreach([[$owner,$sender],[$recipient,$target]] as [$uid,$user]){
   if(!$user||!$user->isEnabled()||$user->getUID()!==$uid||
    !$this->groups->isInGroup($uid,'physio-clinicians')||
    !$this->apps->isEnabledForUser('nextcloud_patients',$user))return false;
  }
  if($this->groups->isInGroup($owner,'physio-patients-readonly')||
     $this->groups->isInGroup($owner,'physio-patients-documentation')||
     $this->sharing->sharingDisabledForUser($owner)||
     !$this->sharing->currentUserCanEnumerateTargetUser($sender,$target))return false;
  if($this->sharing->shareApiInternalDefaultExpireDateEnforced()&&
   (!$this->sharing->shareApiInternalDefaultExpireDate()||$days>$this->sharing->shareApiInternalDefaultExpireDays()))return false;
  return true;
 }
 private function rows($q):array {
  $r=$q->executeQuery();$rows=[];
  try{while($row=$r->fetch(\PDO::FETCH_ASSOC))$rows[]=$row;}
  finally{$r->closeCursor();}
  return $rows;
 }
 private function insert(string $table,array $values):void {
  $q=$this->db->getQueryBuilder();
  $q->insert($table)->values(array_map(fn($v)=>$q->createNamedParameter($v),$values))->executeStatement();
 }
 public function grant(string $owner,string $patient,string $entry,string $recipient,int $revision,int $days,bool $allowReply=false):?array {
  if($days<1||$days>30||$revision<1||!preg_match('/^[a-f0-9]{32}$/D',$entry)||
   !$this->eligible($owner,$recipient,$days))return null;
  $q=$this->db->getQueryBuilder();
  $q->select('e.payload')->from('physio_medical_entries','e')
   ->innerJoin('e','physio_patients','p',$q->expr()->andX($q->expr()->eq('p.id','e.patient_id'),$q->expr()->eq('p.owner','e.owner')));
  foreach(['p.id'=>$patient,'p.owner'=>$owner,'e.id'=>$entry,'p.archived'=>0,'p.revision'=>$revision] as $k=>$v)
   $q->andWhere($q->expr()->eq($k,$q->createNamedParameter($v)));
  $row=$this->rows($q)[0]??null;
  if(!$row)return null;
  $data=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);
  if(!in_array($data['kind'],['recommendation','measurement','functional_scale','result','assessment','examination','visit'],true))return null;
  $id=bin2hex(random_bytes(16));$now=time();$expires=$now+86400*$days;
  $this->insert('physio_consults',['id'=>$id,'owner'=>$owner,'recipient'=>$recipient,'patient_id'=>$patient,
   'entry_id'=>$entry,'revision'=>$revision,'kind'=>$data['kind'],'event_date'=>$data['eventDate'],
   'created_at'=>$now,'expires_at'=>$expires,'revoked_at'=>0,'allow_reply'=>(int)$allowReply]);
  return ['id'=>$id,'expiresAt'=>$expires];
 }
 private function available(string $uid){
  $q=$this->db->getQueryBuilder();
  $q->from('physio_consults','g')->innerJoin('g','physio_patients','p',$q->expr()->andX(
   $q->expr()->eq('p.id','g.patient_id'),$q->expr()->eq('p.owner','g.owner'),$q->expr()->eq('p.revision','g.revision')))
   ->where($q->expr()->eq('g.recipient',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('p.archived',$q->createNamedParameter(0)))
   ->andWhere($q->expr()->eq('g.revoked_at',$q->createNamedParameter(0)))
   ->andWhere($q->expr()->gt('g.expires_at',$q->createNamedParameter(time())));
  return $q;
 }
 private function permitted(array $row,string $uid):bool {
  return $row['recipient']===$uid&&$this->eligible($row['owner'],$uid,(int)ceil(($row['expires_at']-$row['created_at'])/86400));
 }
 public function incoming(string $uid,int $offset):array {
  $q=$this->available($uid);
  $q->select('g.id','g.owner','g.recipient','g.created_at','g.expires_at')->orderBy('g.created_at','DESC')
   ->addOrderBy('g.id','ASC')->setFirstResult($offset)->setMaxResults(26);
  $rows=$this->rows($q);$items=[];
  foreach(array_slice($rows,0,25) as $row)if($this->permitted($row,$uid))$items[]=[
   'id'=>$row['id'],'owner'=>$row['owner'],'expiresAt'=>(int)$row['expires_at']];
  return ['items'=>$items,'hasMore'=>count($rows)>25];
 }
 public function read(string $uid,string $id):?array {
  $q=$this->available($uid);
  $q->select('g.owner','g.recipient','g.created_at','g.expires_at','e.payload')
   ->innerJoin('g','physio_medical_entries','e',$q->expr()->andX($q->expr()->eq('e.id','g.entry_id'),
    $q->expr()->eq('e.owner','g.owner'),$q->expr()->eq('e.patient_id','g.patient_id')))
   ->andWhere($q->expr()->eq('g.id',$q->createNamedParameter($id)));
  $row=$this->rows($q)[0]??null;
  if(!$row||!$this->permitted($row,$uid)||$row['expires_at']<=time())return null;
  $entry=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);
  $this->insert('physio_consult_reads',['id'=>bin2hex(random_bytes(16)),'consult_id'=>$id,'read_at'=>time()]);
  return array_intersect_key($entry,array_flip(['kind','eventDate','body','details']));
 }
 private function invitation(string $uid,string $id):?array {
  $q=$this->available($uid);
  $q->select('g.owner','g.recipient','g.patient_id','g.revision','g.entry_id','g.created_at','g.expires_at')
   ->andWhere($q->expr()->eq('g.id',$q->createNamedParameter($id)))
   ->andWhere($q->expr()->eq('g.allow_reply',$q->createNamedParameter(1)))
   ->andWhere($q->expr()->eq('g.answered_at',$q->createNamedParameter(0)));
  $row=$this->rows($q)[0]??null;
  return $row&&$this->permitted($row,$uid)?$row:null;
 }
 public function canAnswer(string $uid,string $id):bool {
  return $this->invitation($uid,$id)!==null;
 }
 public function answer(string $uid,string $id,string $body):bool {
  $row=$this->invitation($uid,$id);
  if(!$row)return false;
  $data=['kind'=>'consultation','eventDate'=>gmdate('Y-m-d'),'body'=>$body,'details'=>[],
   'corrects'=>null,'consultant'=>$uid,'sourceEntry'=>$row['entry_id'],'consultationId'=>$id];
  return $this->patients->appendEntry($row['owner'],$row['patient_id'],(int)$row['revision'],$data,
   function()use($id,$uid):bool{
    $q=$this->db->getQueryBuilder();
    $now=time();
    $q->update('physio_consults')->set('answered_at',$q->createNamedParameter($now));
    foreach(['id'=>$id,'recipient'=>$uid,'allow_reply'=>1,'answered_at'=>0,'revoked_at'=>0] as $key=>$value)
     $q->andWhere($q->expr()->eq($key,$q->createNamedParameter($value)));
    return $q->andWhere($q->expr()->gt('expires_at',$q->createNamedParameter($now)))->executeStatement()===1;
   })!==null;
 }
 public function revoke(string $owner,string $id):bool {
  $q=$this->db->getQueryBuilder();
  return $q->update('physio_consults')->set('revoked_at',$q->createNamedParameter(time()))
   ->where($q->expr()->eq('owner',$q->createNamedParameter($owner)))
   ->andWhere($q->expr()->eq('id',$q->createNamedParameter($id)))
   ->andWhere($q->expr()->eq('revoked_at',$q->createNamedParameter(0)))->executeStatement()===1;
 }
 public function history(string $uid,string $patient,int $offset):array {
  $q=$this->db->getQueryBuilder();
  $q->select('g.id','g.recipient','g.kind','g.event_date','g.created_at','g.expires_at','g.revoked_at','g.revision','g.allow_reply','g.answered_at','p.archived')
   ->addSelect($q->createFunction('p.revision AS current_revision'))
   ->from('physio_consults','g')->innerJoin('g','physio_patients','p',$q->expr()->andX(
    $q->expr()->eq('p.id','g.patient_id'),$q->expr()->eq('p.owner','g.owner')))
   ->where($q->expr()->eq('g.owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('g.patient_id',$q->createNamedParameter($patient)))
   ->orderBy('g.created_at','DESC')->addOrderBy('g.id','ASC')->setFirstResult($offset)->setMaxResults(26);
  $rows=$this->rows($q);$items=array_slice($rows,0,25);
  foreach($items as &$row){
   $q=$this->db->getQueryBuilder();
   $q->select($q->createFunction('COUNT(*) AS total'),$q->createFunction('MAX(read_at) AS latest'))
    ->from('physio_consult_reads')->where($q->expr()->eq('consult_id',$q->createNamedParameter($row['id'])));
   $row+=$this->rows($q)[0];
  }
  return ['items'=>$items,'hasMore'=>count($rows)>25];
 }
}
