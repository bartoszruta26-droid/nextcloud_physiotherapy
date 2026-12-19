<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;
use OCP\IDBConnection;
use OCP\DB\QueryBuilder\IQueryBuilder;

/** Internal authorization primitive; existing owner-only endpoints remain unchanged. */
final class TeamAccess {
 public function __construct(private IDBConnection $db,private Access $access){}
 public function allows(string $patientId,string $category,string $action):bool {
  if(!preg_match('/\A[a-f0-9]{32}\z/',$patientId)
   || !in_array($category,['demographics','medical','measurements','therapy','imaging'],true)
   || !in_array($action,[Access::READ,Access::APPEND],true))return false;
  $uid=$this->access->uid($action);
  if($uid===null)return false;
  $q=$this->db->getQueryBuilder();
  $q->select('owner','archived')->from('physio_patients')
   ->where($q->expr()->eq('id',$q->createNamedParameter($patientId)));
  $r=$q->executeQuery();
  try{$patient=$r->fetch(\PDO::FETCH_ASSOC);}finally{$r->closeCursor();}
  if(!$patient)return false;
  if($action===Access::APPEND && in_array($patient['archived'],[true,1,'1','t'],true))return false;
  if($patient['owner']===$uid)return true;
  $q=$this->db->getQueryBuilder();
  $q->select('permission')->from('physio_patient_grants')
   ->where($q->expr()->eq('patient_id',$q->createNamedParameter($patientId)))
   ->andWhere($q->expr()->eq('grantee',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('category',$q->createNamedParameter($category)))
   ->andWhere($q->expr()->eq('granted_by',$q->createNamedParameter($patient['owner'])))
   ->andWhere($q->expr()->gt('expires_at',$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT)));
  $r=$q->executeQuery();
  try{$grant=$r->fetch(\PDO::FETCH_ASSOC);}finally{$r->closeCursor();}
  if(!$grant)return false;
  return $grant['permission']===Access::APPEND ||
   ($grant['permission']===Access::READ && $action===Access::READ);
 }
}
