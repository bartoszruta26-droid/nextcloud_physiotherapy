<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\IDBConnection;
use OCP\DB\QueryBuilder\IQueryBuilder;
final class PublicPlanStore {
 public function __construct(private IDBConnection $db){}
 public function outgoing(string $owner,string $planId):array {
  if($owner===''||!PlanShareData::validId($planId))return [];
  $q=$this->db->getQueryBuilder();
  $q->select('id','revision','created_at','expires_at','revoked_at')->from('physio_public_plans')
   ->where($q->expr()->eq('owner',$q->createNamedParameter($owner)))
   ->andWhere($q->expr()->eq('plan_id',$q->createNamedParameter($planId)))
   ->orderBy('created_at','DESC')->addOrderBy('id','ASC')->setMaxResults(100);
  $r=$q->executeQuery();$rows=[];
  try{while($x=$r->fetch(\PDO::FETCH_ASSOC)){
   $rows[]=['id'=>$x['id'],'revision'=>(int)$x['revision'],'createdAt'=>(int)$x['created_at'],'expiresAt'=>(int)$x['expires_at'],'revokedAt'=>$x['revoked_at']===null?null:(int)$x['revoked_at']];
  }}finally{$r->closeCursor();}
  return $rows;
 }
 public function revoke(string $owner,string $id):bool {
  if($owner===''||!PlanShareData::validId($id))return false;
  $q=$this->db->getQueryBuilder();
  return $q->update('physio_public_plans')
   ->set('revoked_at',$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT))
   ->where($q->expr()->eq('owner',$q->createNamedParameter($owner)))
   ->andWhere($q->expr()->eq('id',$q->createNamedParameter($id)))
   ->andWhere($q->expr()->isNull('revoked_at'))->executeStatement()===1;
 }
 public function revokeForPlan(string $owner,string $planId):int {
  if($owner===''||!PlanShareData::validId($planId))return 0;
  $q=$this->db->getQueryBuilder();
  return $q->update('physio_public_plans')
   ->set('revoked_at',$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT))
   ->where($q->expr()->eq('owner',$q->createNamedParameter($owner)))
   ->andWhere($q->expr()->eq('plan_id',$q->createNamedParameter($planId)))
   ->andWhere($q->expr()->isNull('revoked_at'))->executeStatement();
 }
 public function purgeInactive(string $owner,int $now):int {
  if($owner===''||$now<0)return 0;
  $q=$this->db->getQueryBuilder();
  return $q->delete('physio_public_plans')
   ->where($q->expr()->eq('owner',$q->createNamedParameter($owner)))
   ->andWhere($q->expr()->orX(
    $q->expr()->lte('expires_at',$q->createNamedParameter($now,IQueryBuilder::PARAM_INT)),
    $q->expr()->isNotNull('revoked_at')
   ))->executeStatement();
 }
 public function purgeExpired(int $now):int {
  if($now<0)return 0;
  $q=$this->db->getQueryBuilder();
  return $q->delete('physio_public_plans')
   ->where($q->expr()->lte('expires_at',$q->createNamedParameter($now,IQueryBuilder::PARAM_INT)))
   ->executeStatement();
 }
}
