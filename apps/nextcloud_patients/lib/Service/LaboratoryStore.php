<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;
use OCP\IDBConnection;
use OCP\DB\QueryBuilder\IQueryBuilder;
final class LaboratoryStore {
 public function __construct(private IDBConnection $db,private Access $access){}
 public function append(string $patient,int $revision,array $input): ?string {
  $ids=$this->write($patient,$revision,[$input],false);
  return $ids===null?null:$ids[0];
 }
 public function appendBatch(string $patient,int $revision,array $inputs): ?array {
  return $this->write($patient,$revision,$inputs,true);
 }
 private function write(string $patient,int $revision,array $inputs,bool $import): ?array {
  if (!array_is_list($inputs)||count($inputs)<1||count($inputs)>100||$revision>=2147483647) throw new \InvalidArgumentException('Invalid batch');
  $uid=$this->access->uid(Access::APPEND);
  if (!$uid || !preg_match('/^[a-f0-9]{32}$/D',$patient) || $revision<1) return null;
  foreach ($inputs as $input) if (!is_array($input)) throw new \InvalidArgumentException('Invalid observation');
  $values=array_map(static fn(array $input):array=>LaboratoryData::validate($input),$inputs);
  $ids=[];
  $this->db->beginTransaction();
  try {
   $q=$this->db->getQueryBuilder();
   $n=$q->update('physio_patients')->set('revision',$q->createNamedParameter($revision+1,IQueryBuilder::PARAM_INT))
    ->set('updated_at',$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT))
    ->where($q->expr()->eq('id',$q->createNamedParameter($patient)))
    ->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)))
    ->andWhere($q->expr()->eq('revision',$q->createNamedParameter($revision,IQueryBuilder::PARAM_INT)))
    ->andWhere($q->expr()->eq('archived',$q->createNamedParameter(0,IQueryBuilder::PARAM_INT)))->executeStatement();
   if ($n!==1) {$this->db->rollBack();return null;}
   if ($import) {
    $positions = $this->duplicatePositions($patient, $values);
    if ($positions) throw new DuplicateObservations($positions);
   }
   foreach ($values as $v) {
   $id=bin2hex(random_bytes(16));
   $q=$this->db->getQueryBuilder();
   $q->insert('physio_lab_results')->values([
    'id'=>$q->createNamedParameter($id),'patient_id'=>$q->createNamedParameter($patient),
    'author'=>$q->createNamedParameter($uid),'loinc'=>$q->createNamedParameter($v['loinc']),
    'unit'=>$q->createNamedParameter($v['unit']),'observed_on'=>$q->createNamedParameter($v['date']),
    'payload'=>$q->createNamedParameter(json_encode($v,JSON_THROW_ON_ERROR)),
    'created_at'=>$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT)])->executeStatement();
   $ids[]=$id;
   }
   $this->audit($uid,$patient,'lab_append');
   $this->db->commit();return $ids;
  } catch (\Throwable $e) {$this->db->rollBack();throw $e;}
 }
 private static function observationKey(array $row): string {
  $fields = [$row['date'], $row['loinc'], $row['name'], $row['unit']];
  foreach (['value', 'low', 'high'] as $field) {
   $number = $row[$field] ?? null;
   $fields[] = $number === null ? null : ((float)$number == 0.0 ? 0.0 : (float)$number);
  }
  return serialize($fields);
 }

 private static function batchIndex(array $values): array {
  $index = [];
  foreach ($values as $position => $row) {
   $index[self::observationKey($row)][] = $position + 1;
  }
  return $index;
 }

 private function duplicatePositions(string $patient, array $values): array {
  $index = self::batchIndex($values);
  $duplicates = [];
  foreach ($index as $positions) {
   foreach (array_slice($positions, 1) as $position) {
    $duplicates[$position] = true;
   }
  }
  $q = $this->db->getQueryBuilder();
  $dates = array_values(array_unique(array_column($values, 'date')));
  $q->select('payload')->from('physio_lab_results')
   ->where($q->expr()->eq('patient_id', $q->createNamedParameter($patient)))
   ->andWhere($q->expr()->in('observed_on', $q->createNamedParameter($dates, IQueryBuilder::PARAM_STR_ARRAY)));
  $cursor = $q->executeQuery();
  try {
   while ($record = $cursor->fetch(\PDO::FETCH_ASSOC)) {
    $key = self::observationKey(json_decode($record['payload'], true, 512, JSON_THROW_ON_ERROR));
    foreach ($index[$key] ?? [] as $position) {
     $duplicates[$position] = true;
    }
    unset($index[$key]);
    if (!$index) break;
   }
  } finally {
   $cursor->closeCursor();
  }
  ksort($duplicates, SORT_NUMERIC);
  return array_keys($duplicates);
 }

 private function audit(string $uid,string $patient,string $action):void {
  $q=$this->db->getQueryBuilder();
  $q->insert('physio_patient_audit')->values(['id'=>$q->createNamedParameter(bin2hex(random_bytes(16))),
   'actor'=>$q->createNamedParameter($uid),'record_id'=>$q->createNamedParameter($patient),
   'action'=>$q->createNamedParameter($action),'occurred_at'=>$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT)])->executeStatement();
 }
 public function history(string $patient,int $offset=0): ?array {
  $uid=$this->access->uid(Access::READ);
  if (!$uid || !preg_match('/^[a-f0-9]{32}$/D',$patient) || $offset<0 || $offset>100000) return null;
  $q=$this->db->getQueryBuilder();
  $q->select('id')->from('physio_patients')->where($q->expr()->eq('id',$q->createNamedParameter($patient)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)));
  $check=$q->executeQuery();
  try {$allowed=$check->fetch(\PDO::FETCH_ASSOC)!==false;} finally {$check->closeCursor();}
  if (!$allowed) return null;
  $q=$this->db->getQueryBuilder();
  $q->select('l.id','l.payload','l.author','l.created_at')->from('physio_lab_results','l')
   ->innerJoin('l','physio_patients','p',$q->expr()->eq('l.patient_id','p.id'))
   ->where($q->expr()->eq('p.id',$q->createNamedParameter($patient)))
   ->andWhere($q->expr()->eq('p.owner',$q->createNamedParameter($uid)))
   ->orderBy('l.observed_on','DESC')->addOrderBy('l.id','ASC')->setFirstResult($offset)->setMaxResults(51);
  $r=$q->executeQuery();$rows=[];
  try {while ($x=$r->fetch(\PDO::FETCH_ASSOC)) $rows[]=array_merge(json_decode($x['payload'],true,512,JSON_THROW_ON_ERROR),['id'=>$x['id'],'author'=>$x['author'],'createdAt'=>(int)$x['created_at']]);}
  finally {$r->closeCursor();}
  $this->audit($uid,$patient,'lab_read');
  return ['items'=>array_slice($rows,0,50),'hasMore'=>count($rows)>50];
 }
}
