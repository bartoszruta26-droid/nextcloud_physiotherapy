<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;
use OCP\IDBConnection;
use OCP\DB\QueryBuilder\IQueryBuilder;
final class PatientStore {
 public function __construct(private IDBConnection $db){}
 private function audit(string $uid,string $action,?string $id=null):void{
  $q=$this->db->getQueryBuilder();
  $q->insert('physio_patient_audit')->values(['id'=>$q->createNamedParameter(bin2hex(random_bytes(16))),'actor'=>$q->createNamedParameter($uid),'record_id'=>$q->createNamedParameter($id),'action'=>$q->createNamedParameter($action),'occurred_at'=>$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT)])->executeStatement();
 }
 public function byProgram(string $uid,string $id):?array{
  $q=$this->db->getQueryBuilder();
  $q->select('c.id','c.payload','c.revision','c.archived')->from('physio_patients','c')
   ->innerJoin('c','physio_chart_plans','h',$q->expr()->andX(
    $q->expr()->eq('c.owner','h.owner'),$q->expr()->eq('c.id','h.patient_id')))
   ->innerJoin('h','physio_plans','p',$q->expr()->andX(
    $q->expr()->eq('p.owner','h.owner'),$q->expr()->eq('p.id','h.plan_id')))
   ->where($q->expr()->eq('c.owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('h.plan_id',$q->createNamedParameter($id)))
   ->andWhere($q->expr()->eq('h.revision',$q->createNamedParameter(1)));
  $r=$q->executeQuery();
  try{$row=$r->fetch(\PDO::FETCH_ASSOC);}finally{$r->closeCursor();}
  if(!$row)return null;
  $data=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);
  return ['id'=>$row['id'],'revision'=>(int)$row['revision'],
   'archived'=>in_array($row['archived'],[true,1,'1','t'],true),
   'givenName'=>$data['givenName']??'','familyName'=>$data['familyName']??''];
 }
 public function list(string $uid,int $offset):array{
  $q=$this->db->getQueryBuilder();
  $q->select('id','payload','revision','archived','updated_at')->from('physio_patients')->where($q->expr()->eq('owner',$q->createNamedParameter($uid)))->orderBy('updated_at','DESC')->addOrderBy('id','ASC')->setFirstResult($offset)->setMaxResults(100);
  $r=$q->executeQuery();$rows=[];
  try{while($x=$r->fetch(\PDO::FETCH_ASSOC))$rows[]=array_merge(json_decode($x['payload'],true,512,JSON_THROW_ON_ERROR),['id'=>$x['id'],'revision'=>(int)$x['revision'],'archived'=>in_array($x['archived'],[true,1,'1','t'],true),'updatedAt'=>(int)$x['updated_at']]);}finally{$r->closeCursor();}
  $this->audit($uid,'list');return $rows;
 }
 public function create(string $uid,array $data):string{
  $id=bin2hex(random_bytes(16));$this->db->beginTransaction();
  try{$q=$this->db->getQueryBuilder();$q->insert('physio_patients')->values(['id'=>$q->createNamedParameter($id),'owner'=>$q->createNamedParameter($uid),'payload'=>$q->createNamedParameter(json_encode($data,JSON_THROW_ON_ERROR)),'revision'=>$q->createNamedParameter(1,IQueryBuilder::PARAM_INT),'archived'=>$q->createNamedParameter(0,IQueryBuilder::PARAM_INT),'updated_at'=>$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT)])->executeStatement();$this->audit($uid,'create',$id);$this->db->commit();return $id;}catch(\Throwable $e){$this->db->rollBack();throw $e;}
 }
 public function change(string $uid,string $id,int $revision,?array $data,bool $archive):bool{
  $this->db->beginTransaction();
  try{
   $q=$this->db->getQueryBuilder();$q->update('physio_patients')->set('revision',$q->createNamedParameter($revision+1,IQueryBuilder::PARAM_INT))->set('updated_at',$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT))->where($q->expr()->eq('id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)))->andWhere($q->expr()->eq('revision',$q->createNamedParameter($revision,IQueryBuilder::PARAM_INT)))->andWhere($q->expr()->eq('archived',$q->createNamedParameter(0,IQueryBuilder::PARAM_INT)));
   if($archive)$q->set('archived',$q->createNamedParameter(1,IQueryBuilder::PARAM_INT));
   else $q->set('payload',$q->createNamedParameter(json_encode($data,JSON_THROW_ON_ERROR)));
   $ok=$q->executeStatement()===1;
   if($ok)$this->audit($uid,$archive?'archive':'update',$id);
   $this->db->commit();return $ok;
  }catch(\Throwable $e){$this->db->rollBack();throw $e;}
 }
 public function restore(string $uid,string $id,int $revision):bool{
  $this->db->beginTransaction();
  try{
   $q=$this->db->getQueryBuilder();
   $ok=$q->update('physio_patients')->set('archived',$q->createNamedParameter(0,IQueryBuilder::PARAM_INT))->set('revision',$q->createNamedParameter($revision+1,IQueryBuilder::PARAM_INT))->set('updated_at',$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT))->where($q->expr()->eq('id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)))->andWhere($q->expr()->eq('revision',$q->createNamedParameter($revision,IQueryBuilder::PARAM_INT)))->andWhere($q->expr()->eq('archived',$q->createNamedParameter(1,IQueryBuilder::PARAM_INT)))->executeStatement()===1;
   if($ok)$this->audit($uid,'restore',$id);
   $this->db->commit();return $ok;
  }catch(\Throwable $e){$this->db->rollBack();throw $e;}
 }
 public function auditHistory(string $uid,string $id,int $offset):?array {
  $q=$this->db->getQueryBuilder();
  $q->select('id')->from('physio_patients')->where($q->expr()->eq('id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)));
  $r=$q->executeQuery();try{$allowed=$r->fetch(\PDO::FETCH_ASSOC)!==false;}finally{$r->closeCursor();}
  if(!$allowed)return null;
  $q=$this->db->getQueryBuilder();
  $q->select('action','actor','occurred_at')->from('physio_patient_audit','a')->innerJoin('a','physio_patients','p',$q->expr()->eq('a.record_id','p.id'))->where($q->expr()->eq('a.record_id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('p.owner',$q->createNamedParameter($uid)))->andWhere($q->expr()->neq('action',$q->createNamedParameter('audit_read')))->orderBy('occurred_at','DESC')->addOrderBy('a.id','DESC')->setFirstResult($offset)->setMaxResults(51);
  $r=$q->executeQuery();$rows=[];
  try{while($x=$r->fetch(\PDO::FETCH_ASSOC))$rows[]=['action'=>$x['action'],'actor'=>$x['actor'],'occurredAt'=>(int)$x['occurred_at']];}finally{$r->closeCursor();}
  $this->audit($uid,'audit_read',$id);
  return ['items'=>array_slice($rows,0,50),'hasMore'=>count($rows)>50];
 }
 /** Full medical grant only; narrower category grants never expose mixed payloads. */
 public function sharedEntries(string $uid,string $id,int $offset):array {
  $q=$this->db->getQueryBuilder();
  $q->select('e.id','e.payload','e.created_at','e.seq','e.owner')->from('physio_medical_entries','e')
   ->innerJoin('e','physio_patients','p',$q->expr()->eq('e.patient_id','p.id'))
   ->innerJoin('p','physio_patient_grants','g',$q->expr()->eq('p.id','g.patient_id'))
   ->where($q->expr()->eq('p.id',$q->createNamedParameter($id)))
   ->andWhere($q->expr()->eq('g.grantee',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('g.granted_by','p.owner'))
   ->andWhere($q->expr()->eq('g.category',$q->createNamedParameter('medical')))
   ->andWhere($q->expr()->in('g.permission',$q->createNamedParameter(['read','append'],IQueryBuilder::PARAM_STR_ARRAY)))
   ->andWhere($q->expr()->gt('g.expires_at',$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT)))
   ->orderBy('e.seq','DESC')->setFirstResult($offset)->setMaxResults(50);
  $r=$q->executeQuery();$rows=[];
  try{while($x=$r->fetch(\PDO::FETCH_ASSOC))$rows[]=array_merge(json_decode($x['payload'],true,512,JSON_THROW_ON_ERROR),['id'=>$x['id'],'createdAt'=>(int)$x['created_at'],'sequence'=>(int)$x['seq'],'createdBy'=>$x['owner']]);}finally{$r->closeCursor();}
  $this->audit($uid,'team_medical_read',$id);return $rows;
 }
 public function entries(string $uid,string $id,int $offset):?array {
  $q=$this->db->getQueryBuilder();
  $q->select('id')->from('physio_patients')->where($q->expr()->eq('id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)));
  $r=$q->executeQuery();try{$allowed=$r->fetch(\PDO::FETCH_ASSOC)!==false;}finally{$r->closeCursor();}
  if(!$allowed)return null;
  $q=$this->db->getQueryBuilder();
  $q->select('e.id','e.payload','e.created_at','e.seq','e.owner')->from('physio_medical_entries','e')->innerJoin('e','physio_patients','p',$q->expr()->eq('e.patient_id','p.id'))->where($q->expr()->eq('e.patient_id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('p.owner',$q->createNamedParameter($uid)))->orderBy('e.seq','DESC')->setFirstResult($offset)->setMaxResults(50);
  $r=$q->executeQuery();$rows=[];
  try{while($x=$r->fetch(\PDO::FETCH_ASSOC)){
   $data=json_decode($x['payload'],true,512,JSON_THROW_ON_ERROR);
   $rows[]=array_merge($data,['id'=>$x['id'],'createdAt'=>(int)$x['created_at'],'sequence'=>(int)$x['seq'],'createdBy'=>$data['consultant']??$x['owner']]);}}finally{$r->closeCursor();}
  $this->audit($uid,'medical_read',$id);return $rows;
 }
 public function programHistory(string $uid,string $id):?array {
  return $this->clinicalHistory($uid,$id,ProgramHistory::class);
 }
 public function sourceEntry(string $uid,string $id,string $entryId):?array {
  $q=$this->db->getQueryBuilder();
  $q->select('e.payload','e.seq')->from('physio_medical_entries','e')
   ->innerJoin('e','physio_patients','p',$q->expr()->andX(
    $q->expr()->eq('p.id','e.patient_id'),$q->expr()->eq('p.owner','e.owner')))
   ->where($q->expr()->eq('e.owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('e.patient_id',$q->createNamedParameter($id)))
   ->andWhere($q->expr()->eq('e.id',$q->createNamedParameter($entryId)));
  $r=$q->executeQuery();
  try{$row=$r->fetch(\PDO::FETCH_ASSOC);}finally{$r->closeCursor();}
  if(!$row)return null;
  $entry=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);
  if(!in_array($entry['kind'],['visit','assessment','examination','measurement','functional_scale','result','neurology'],true))return null;
  $q=$this->db->getQueryBuilder();
  $q->select('payload','seq')->from('physio_medical_entries')
   ->where($q->expr()->eq('owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('patient_id',$q->createNamedParameter($id)))
   ->andWhere($q->expr()->gt('seq',$q->createNamedParameter((int)$row['seq'],IQueryBuilder::PARAM_INT)))
   ->orderBy('seq','DESC');
  $r=$q->executeQuery();$corrections=[];
  try{
   while($later=$r->fetch(\PDO::FETCH_ASSOC)){
    $item=json_decode($later['payload'],true,512,JSON_THROW_ON_ERROR);
    if($item['kind']==='correction'&&$item['corrects']===$entryId){
     $corrections[]=['sequence'=>(int)$later['seq'],'date'=>$item['eventDate'],'body'=>$item['body']];
    }
   }
  }finally{$r->closeCursor();}
  $this->audit($uid,'medical_read',$id);
  return ['id'=>$entryId,'sequence'=>(int)$row['seq'],'corrections'=>$corrections]+$entry;
 }
 public function measurementHistory(string $uid,string $id,bool $bodyMap=false):?array {
  return $this->clinicalHistory($uid,$id,$bodyMap?BodyTimeline::class:MeasurementHistory::class);
 }
 public function neurologicalHistory(string $uid,string $id):?array {
  return $this->clinicalHistory($uid,$id,NeurologicalHistory::class);
 }
 private function clinicalHistory(string $uid,string $id,string $summary):?array {
  $q=$this->db->getQueryBuilder();
  $q->select('id')->from('physio_patients')->where($q->expr()->eq('id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)));
  $r=$q->executeQuery();try{$allowed=$r->fetch(\PDO::FETCH_ASSOC)!==false;}finally{$r->closeCursor();}
  if(!$allowed)return null;
  $q=$this->db->getQueryBuilder();
  $q->select('e.id','e.payload','e.seq')->from('physio_medical_entries','e')->innerJoin('e','physio_patients','p',$q->expr()->eq('e.patient_id','p.id'))->where($q->expr()->eq('e.patient_id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('p.owner',$q->createNamedParameter($uid)))->orderBy('e.seq','DESC')->setMaxResults(($summary===ProgramHistory::class?ProgramHistory::LIMIT:MeasurementHistory::LIMIT)+1);
  $r=$q->executeQuery();
  try{
   $entries=(function()use($r){while($x=$r->fetch(\PDO::FETCH_ASSOC))yield array_merge(json_decode($x['payload'],true,512,JSON_THROW_ON_ERROR),['id'=>$x['id'],'sequence'=>(int)$x['seq']]);})();
   $result=$summary::summarize($entries);
  }finally{$r->closeCursor();}
  $this->audit($uid,'medical_read',$id);return $result;
 }
 public function appendEntry(string $uid,string $id,int $revision,array $data,?callable $claim=null,?string $sessionId=null):?array {
  $this->db->beginTransaction();
  try{
   $q=$this->db->getQueryBuilder();
   // Resolve the current owner without exposing the patient payload.
   $lookup=$this->db->getQueryBuilder();
   $lookup->select('owner')->from('physio_patients')->where($lookup->expr()->eq('id',$lookup->createNamedParameter($id)));
   $result=$lookup->executeQuery();
   try{$patient=$result->fetch(\PDO::FETCH_ASSOC);}finally{$result->closeCursor();}
   if(!$patient){$this->db->rollBack();return null;}
   $owner=$patient['owner'];
   $ok=$q->update('physio_patients')->set('revision',$q->createNamedParameter($revision+1,IQueryBuilder::PARAM_INT))->set('updated_at',$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT))->where($q->expr()->eq('id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($owner)))->andWhere($q->expr()->eq('revision',$q->createNamedParameter($revision,IQueryBuilder::PARAM_INT)))->andWhere($q->expr()->eq('archived',$q->createNamedParameter(0,IQueryBuilder::PARAM_INT)))->executeStatement()===1;
   if(!$ok){$this->db->rollBack();return null;}
   if($owner!==$uid){
    // Session snapshots and consultation claims remain owner-only.
    if($sessionId!==null||$claim!==null){$this->db->rollBack();return null;}
    $grant=$this->db->getQueryBuilder();
    $grant->select('patient_id')->from('physio_patient_grants')
     ->where($grant->expr()->eq('patient_id',$grant->createNamedParameter($id)))
     ->andWhere($grant->expr()->eq('granted_by',$grant->createNamedParameter($owner)))
     ->andWhere($grant->expr()->eq('grantee',$grant->createNamedParameter($uid)))
     ->andWhere($grant->expr()->eq('category',$grant->createNamedParameter('medical')))
     ->andWhere($grant->expr()->eq('permission',$grant->createNamedParameter('append')))
     ->andWhere($grant->expr()->gt('expires_at',$grant->createNamedParameter(time(),IQueryBuilder::PARAM_INT)));
    $result=$grant->executeQuery();
    try{$permitted=$result->fetch(\PDO::FETCH_ASSOC)!==false;}finally{$result->closeCursor();}
    if(!$permitted){$this->db->rollBack();return null;}
   }
   if($claim!==null&&!$claim()){$this->db->rollBack();return null;}
   $entry=bin2hex(random_bytes(16));
   if($sessionId!==null){
    $source=new SessionResult($this->db);
    $data=SessionResult::snapshot($source->find($uid,$id,$sessionId));
    $entry=substr(hash('sha256','therapy-session:'.$id.':'.$sessionId),0,32);
    $q=$this->db->getQueryBuilder();
    $q->select('id')->from('physio_medical_entries')->where($q->expr()->eq('id',$q->createNamedParameter($entry)));
    $r=$q->executeQuery();
    try{$exists=$r->fetch(\PDO::FETCH_ASSOC)!==false;}finally{$r->closeCursor();}
    if($exists)throw new \DomainException('Already recorded');
   }
   if($data['corrects']!==null){
    $q=$this->db->getQueryBuilder();
    $q->select('id')->from('physio_medical_entries')->where($q->expr()->eq('id',$q->createNamedParameter($data['corrects'])))->andWhere($q->expr()->eq('patient_id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)));
    $r=$q->executeQuery();try{$exists=$r->fetch(\PDO::FETCH_ASSOC)!==false;}finally{$r->closeCursor();}
    if(!$exists)throw new \InvalidArgumentException('Correction target unavailable');
   }
   $q=$this->db->getQueryBuilder();
   $q->insert('physio_medical_entries')->values(['id'=>$q->createNamedParameter($entry),'patient_id'=>$q->createNamedParameter($id),'owner'=>$q->createNamedParameter($uid),'payload'=>$q->createNamedParameter(json_encode($data,JSON_THROW_ON_ERROR)),'created_at'=>$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT),'seq'=>$q->createNamedParameter($revision+1,IQueryBuilder::PARAM_INT)])->executeStatement();
   $this->audit($claim===null?$uid:$data['consultant'],$claim===null?'medical_append':'consult_reply',$id);$this->db->commit();return ['id'=>$entry,'revision'=>$revision+1];
  }catch(\Throwable $e){$this->db->rollBack();throw $e;}
 }
}
