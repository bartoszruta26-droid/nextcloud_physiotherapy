<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\IDBConnection;
use OCP\DB\QueryBuilder\IQueryBuilder;
final class PlanShareStore {
 public function __construct(private IDBConnection $db,private PlanStore $plans){}
 public function create(string $uid,string $planId,string $recipient,int $days,int $revision):?array {
  $saved=$this->plans->find($uid,$planId);
  if(!$saved||$saved['revision']!==$revision)return null;
  $snapshot=PlanData::importSnapshot(['format'=>'nextcloud-physiotherapy-plan','version'=>1,'plan'=>$saved['data']]);
  $id=bin2hex(random_bytes(16));$expires=PlanShareData::expires($days,time());$q=$this->db->getQueryBuilder();
  $q->insert('physio_plan_grants')->values(['id'=>$q->createNamedParameter($id),'plan_id'=>$q->createNamedParameter($planId),'owner'=>$q->createNamedParameter($uid),'recipient'=>$q->createNamedParameter($recipient),'payload'=>$q->createNamedParameter(json_encode($snapshot,JSON_THROW_ON_ERROR)),'revision'=>$q->createNamedParameter($revision,IQueryBuilder::PARAM_INT),'expires_at'=>$q->createNamedParameter($expires,IQueryBuilder::PARAM_INT)])->executeStatement();
  return ['id'=>$id,'expiresAt'=>$expires,'revision'=>$revision];
 }
 public function read(string $recipient,string $id):?array {
  $q=$this->db->getQueryBuilder();
  $q->select('g.payload','g.revision','g.expires_at')->from('physio_plan_grants','g')->innerJoin('g','physio_plans','p',$q->expr()->andX($q->expr()->eq('p.id','g.plan_id'),$q->expr()->eq('p.owner','g.owner')))->where($q->expr()->eq('g.id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('g.recipient',$q->createNamedParameter($recipient)))->andWhere($q->expr()->gt('g.expires_at',$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT)));
  $r=$q->executeQuery();try{$row=$r->fetch(\PDO::FETCH_ASSOC);return !$row?null:['plan'=>json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR),'revision'=>(int)$row['revision'],'expiresAt'=>(int)$row['expires_at']];}finally{$r->closeCursor();}
 }
 public function incoming(string $uid,int $offset):array{
  $q=$this->db->getQueryBuilder();
  $q->select('g.id','g.payload','g.revision','g.expires_at')->from('physio_plan_grants','g')->innerJoin('g','physio_plans','p',$q->expr()->andX($q->expr()->eq('p.id','g.plan_id'),$q->expr()->eq('p.owner','g.owner')))->where($q->expr()->eq('g.recipient',$q->createNamedParameter($uid)))->andWhere($q->expr()->gt('g.expires_at',$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT)))->orderBy('g.expires_at','ASC')->addOrderBy('g.id','ASC')->setFirstResult($offset)->setMaxResults(51);
  $r=$q->executeQuery();$rows=[];
  try{while($x=$r->fetch(\PDO::FETCH_ASSOC)){
   $data=json_decode($x['payload'],true,512,JSON_THROW_ON_ERROR);
   $rows[]=['id'=>$x['id'],'title'=>$data['title'],'revision'=>(int)$x['revision'],'expiresAt'=>(int)$x['expires_at'],'itemCount'=>count($data['items'])];
  }}finally{$r->closeCursor();}
  return ['items'=>array_slice($rows,0,50),'hasMore'=>count($rows)>50];
 }
 public function outgoing(string $uid,string $planId):array {
  $q=$this->db->getQueryBuilder();$q->select('id','recipient','revision','expires_at')->from('physio_plan_grants')->where($q->expr()->eq('owner',$q->createNamedParameter($uid)))->andWhere($q->expr()->eq('plan_id',$q->createNamedParameter($planId)))->orderBy('expires_at','DESC')->addOrderBy('id','ASC')->setMaxResults(100);
  $r=$q->executeQuery();$rows=[];try{while($x=$r->fetch(\PDO::FETCH_ASSOC))$rows[]=['id'=>$x['id'],'recipient'=>$x['recipient'],'revision'=>(int)$x['revision'],'expiresAt'=>(int)$x['expires_at']];}finally{$r->closeCursor();}return $rows;
 }
 public function revoke(string $uid,string $id):bool{
  $q=$this->db->getQueryBuilder();return $q->delete('physio_plan_grants')->where($q->expr()->eq('id',$q->createNamedParameter($id)))->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)))->executeStatement()===1;
 }
}
