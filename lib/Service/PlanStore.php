<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\IDBConnection;
final class PlanStore {
 public function __construct(private IDBConnection $db) {}
 public function list(string $uid): array {
  $q=$this->db->getQueryBuilder();
  $q->select('id','payload','updated_at','revision')->from('physio_plans')->where($q->expr()->eq('owner',$q->createNamedParameter($uid)))->orderBy('updated_at','DESC')->addOrderBy('id','ASC');
  $r=$q->executeQuery(); $rows=[];
  try {while ($row=$r->fetch(\PDO::FETCH_ASSOC)) $rows[]=array_merge(json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR),['id'=>$row['id'],'updatedAt'=>(int)$row['updated_at'],'revision'=>(int)$row['revision']]);}
  finally {$r->closeCursor();}
  return $rows;
 }
 public function chartPrograms(string $uid):array {
  $q=$this->db->getQueryBuilder();
  $q->select('h.plan_id')->from('physio_chart_plans','h')
   ->innerJoin('h','physio_plans','p',$q->expr()->andX(
    $q->expr()->eq('p.owner','h.owner'),$q->expr()->eq('p.id','h.plan_id')))
   ->where($q->expr()->eq('h.owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('h.revision',$q->createNamedParameter(1)));
  $r=$q->executeQuery();$ids=[];
  try{while($row=$r->fetch(\PDO::FETCH_ASSOC))$ids[$row['plan_id']]=true;}
  finally{$r->closeCursor();}
  return $ids;
 }
 public function create(string $uid,array $data): string {
  $id=bin2hex(random_bytes(16)); $q=$this->db->getQueryBuilder();
  $q->insert('physio_plans')->values(['id'=>$q->createNamedParameter($id),'owner'=>$q->createNamedParameter($uid),'payload'=>$q->createNamedParameter(json_encode($data,JSON_THROW_ON_ERROR)),'updated_at'=>$q->createNamedParameter(time()),'revision'=>$q->createNamedParameter(1)])->executeStatement();
  return $id;
 }
 public function owns(string $uid,string $id): bool {
  $q=$this->db->getQueryBuilder();$q->select('id')->from('physio_plans')->where($q->expr()->eq('id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)));
  $r=$q->executeQuery();try{return $r->fetch(\PDO::FETCH_ASSOC)!==false;}finally{$r->closeCursor();}
 }
 public function find(string $uid,string $id): ?array {
  $q=$this->db->getQueryBuilder();
  $q->select('payload','revision')->from('physio_plans')->where($q->expr()->eq('id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)));
  $r=$q->executeQuery();try{$row=$r->fetch(\PDO::FETCH_ASSOC);return $row===false?null:['data'=>json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR),'revision'=>(int)$row['revision']];}finally{$r->closeCursor();}
 }
 public function chartPatient(string $uid,string $id):?string {
  $q=$this->db->getQueryBuilder();
  $q->select('patient_id')->from('physio_chart_plans')
   ->where($q->expr()->eq('plan_id',$q->createNamedParameter($id)))
   ->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)))
   ->setMaxResults(1);
  $r=$q->executeQuery();
  try{return $r->fetch(\PDO::FETCH_ASSOC)['patient_id']??null;}finally{$r->closeCursor();}
 }
 public function recordVersion(string $uid,string $patient,string $id,int $revision,array $data):void {
  $q=$this->db->getQueryBuilder();
  $values=['owner'=>$uid,'patient_id'=>$patient,'plan_id'=>$id,'revision'=>$revision,
   'payload'=>json_encode($data,JSON_THROW_ON_ERROR),'created_at'=>time()];
  $q->insert('physio_chart_plans')->values(array_map(fn($v)=>$q->createNamedParameter($v),$values))->executeStatement();
 }
 public function update(string $uid,string $id,array $data,int $revision): bool {
  $q=$this->db->getQueryBuilder();
  $this->db->beginTransaction();
  try {
   $ok=$q->update('physio_plans')->set('payload',$q->createNamedParameter(json_encode($data,JSON_THROW_ON_ERROR)))->set('updated_at',$q->createNamedParameter(time()))->set('revision',$q->createNamedParameter($revision+1))->where($q->expr()->eq('id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)))->andWhere($q->expr()->eq('revision',$q->createNamedParameter($revision)))->executeStatement()===1;
   if($ok){
    $q=$this->db->getQueryBuilder();
    $q->select('patient_id','payload')->from('physio_chart_plans')
     ->where($q->expr()->eq('plan_id',$q->createNamedParameter($id)))
     ->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)))
     ->andWhere($q->expr()->eq('revision',$q->createNamedParameter(1)));
    $r=$q->executeQuery();
    try{$row=$r->fetch(\PDO::FETCH_ASSOC);}finally{$r->closeCursor();}
    if($row){
     $initial=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);
     $data['references']=$initial['references']??[];
     $this->recordVersion($uid,$row['patient_id'],$id,$revision+1,$data);
    }
   }
   $this->db->commit();return $ok;
  }catch(\Throwable $e){$this->db->rollBack();throw $e;}
 }
 public function delete(string $uid,string $id): bool {
  $q=$this->db->getQueryBuilder();
  $this->db->beginTransaction();try{$ok=$q->delete('physio_plans')->where($q->expr()->eq('id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)))->executeStatement()>0;if($ok){$q=$this->db->getQueryBuilder();$q->delete('physio_plan_grants')->where($q->expr()->eq('plan_id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)))->executeStatement();}$this->db->commit();return $ok;}catch(\Throwable $e){$this->db->rollBack();throw $e;}
 }
}