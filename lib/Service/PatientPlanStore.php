<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\IDBConnection;
final class PatientPlanStore {
 public function __construct(private IDBConnection $db,private PatientPlanAccess $access,private PlanStore $plans){}
 public function link(string $uid,string $patientId,string $planId):bool {
  if(!PlanShareData::validId($planId)||!$this->access->allows($uid,$patientId)||!$this->plans->owns($uid,$planId))return false;
  $q=$this->db->getQueryBuilder();
  $q->insert('physio_patient_plans')->values([
   'id'=>$q->createNamedParameter(bin2hex(random_bytes(16))),'plan_id'=>$q->createNamedParameter($planId),'patient_id'=>$q->createNamedParameter($patientId),
   'owner'=>$q->createNamedParameter($uid),'created_at'=>$q->createNamedParameter(time())
  ])->executeStatement();
  return true;
 }
 /** Atomically create an owned plan and its patient association. Data must already be validated. */
 public function createForPatient(string $uid,string $patientId,array $data):?string {
  if(!$this->access->allows($uid,$patientId))return null;
  $this->db->beginTransaction();
  try {
   $id=$this->plans->create($uid,$data);
   if(!$this->link($uid,$patientId,$id)){
    $this->db->rollBack();return null;
   }
   $this->db->commit();return $id;
  }catch(\Throwable $e){$this->db->rollBack();throw $e;}
 }
 public function history(string $uid,string $patientId):array {
  if(!$this->access->allows($uid,$patientId))return [];
  $q=$this->db->getQueryBuilder();
  $q->select('plan_id','created_at')->from('physio_patient_plans')
   ->where($q->expr()->eq('owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('patient_id',$q->createNamedParameter($patientId)))
   ->orderBy('created_at','DESC')->addOrderBy('plan_id','ASC');
  $r=$q->executeQuery();$rows=[];
  try{while($row=$r->fetch(\PDO::FETCH_ASSOC))$rows[]=$row;}finally{$r->closeCursor();}
  $out=[];
  foreach($rows as $row){
   $plan=$this->plans->find($uid,$row['plan_id']);
   if($plan!==null)$out[]=['planId'=>$row['plan_id'],'linkedAt'=>(int)$row['created_at'],'plan'=>$plan];
  }
  return $out;
 }
}
