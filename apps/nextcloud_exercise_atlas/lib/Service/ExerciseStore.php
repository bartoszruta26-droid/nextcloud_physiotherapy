<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Service;
use OCP\IDBConnection;
final class ExerciseStore {
 public function __construct(private IDBConnection $db) {}
 private function decode(array $r, string $uid): array {
  return array_merge(['primaryMuscles'=>[],'secondaryMuscles'=>[]],json_decode($r['payload'],true,512,JSON_THROW_ON_ERROR),['id'=>$r['id'],'editable'=>$r['owner']===$uid,'updatedAt'=>(int)$r['updated_at']]);
 }
 public function list(string $uid): array {
  $q=$this->db->getQueryBuilder();
  $q->select('e.id','e.owner','e.payload','e.updated_at')->from('exatlas_exercises','e')
   ->leftJoin('e','exatlas_shares','s',$q->expr()->andX($q->expr()->eq('s.exercise_id','e.id'),$q->expr()->eq('s.recipient',$q->createNamedParameter($uid))))
   ->where($q->expr()->orX($q->expr()->eq('e.owner',$q->createNamedParameter($uid)),$q->expr()->isNotNull('s.recipient')))
   ->orderBy('e.updated_at','DESC')->addOrderBy('e.id','ASC');
  $res=$q->executeQuery(); $rows=[];
  try { while ($r=$res->fetch(\PDO::FETCH_ASSOC)) $rows[]=$this->decode($r,$uid); } finally {$res->closeCursor();}
  return $rows;
 }
 public function owns(string $id,string $uid): bool {
  $q=$this->db->getQueryBuilder(); $q->select('id')->from('exatlas_exercises')->where($q->expr()->eq('id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)));
  $r=$q->executeQuery(); try {return $r->fetch(\PDO::FETCH_ASSOC)!==false;} finally {$r->closeCursor();}
 }
 public function create(string $uid,array $data): string {
  $id=bin2hex(random_bytes(16));
  $this->insertPin($uid,$id,$data);
  return $id;
 }
 public function insertPin(string $uid,string $id,array $data):void {
  $q=$this->db->getQueryBuilder();
  $q->insert('exatlas_exercises')->values(['id'=>$q->createNamedParameter($id),'owner'=>$q->createNamedParameter($uid),'payload'=>$q->createNamedParameter(json_encode($data,JSON_THROW_ON_ERROR)),'updated_at'=>$q->createNamedParameter(time())])->executeStatement();
 }
 public function update(string $id,string $uid,array $data): bool {
  if (!$this->owns($id,$uid)) return false;
  $q=$this->db->getQueryBuilder(); $q->update('exatlas_exercises')->set('payload',$q->createNamedParameter(json_encode($data,JSON_THROW_ON_ERROR)))->set('updated_at',$q->createNamedParameter(time()))->where($q->expr()->eq('id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)))->executeStatement();
  return true;
 }
 public function delete(string $id,string $uid): bool {
  if (!$this->owns($id,$uid)) return false;
  $this->db->beginTransaction();
  try {
   $q=$this->db->getQueryBuilder(); $q->delete('exatlas_exercises')->where($q->expr()->eq('id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)))->executeStatement();
   $q=$this->db->getQueryBuilder(); $q->delete('exatlas_shares')->where($q->expr()->eq('exercise_id',$q->createNamedParameter($id)))->executeStatement();
   $this->db->commit(); return true;
  } catch (\Throwable $e) {$this->db->rollBack(); throw $e;}
 }
 public function share(string $id,string $uid,string $recipient): bool {
  if (!$this->owns($id,$uid)) return false;
  $q=$this->db->getQueryBuilder();
  $q->select('recipient')->from('exatlas_shares')->where($q->expr()->eq('exercise_id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('recipient',$q->createNamedParameter($recipient)));
  $r=$q->executeQuery(); try {$exists=$r->fetch(\PDO::FETCH_ASSOC)!==false;} finally {$r->closeCursor();}
  if (!$exists) {
   $q=$this->db->getQueryBuilder(); $q->insert('exatlas_shares')->values(['exercise_id'=>$q->createNamedParameter($id),'recipient'=>$q->createNamedParameter($recipient)])->executeStatement();
  }
  return true;
 }
 public function revoke(string $id,string $uid,string $recipient): bool {
  if (!$this->owns($id,$uid)) return false;
  $q=$this->db->getQueryBuilder(); $q->delete('exatlas_shares')->where($q->expr()->eq('exercise_id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('recipient',$q->createNamedParameter($recipient)))->executeStatement();
  return true;
 }
}