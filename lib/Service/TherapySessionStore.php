<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\IDBConnection;
use OCP\DB\QueryBuilder\IQueryBuilder;
use InvalidArgumentException;

final class TherapySessionStore {
 public function __construct(private IDBConnection $db,private PlanShareStore $grants){}
 public function record(string $uid,string $grantId,int $revision,array $input):?string {
  if(!PlanShareData::validUid($uid)||!PlanShareData::validId($grantId))return null;
  $grant=$this->grants->read($uid,$grantId);
  if($grant===null||$grant['revision']!==$revision)return null;
  $data=TherapySessionData::normalize($input,$grant['plan']['items']);
  $id=bin2hex(random_bytes(16));
  $q=$this->db->getQueryBuilder();
  $q->insert('physio_sessions')->values([
   'id'=>$q->createNamedParameter($id),
   'recipient'=>$q->createNamedParameter($uid),
   'grant_id'=>$q->createNamedParameter($grantId),
   'revision'=>$q->createNamedParameter($revision,IQueryBuilder::PARAM_INT),
   'created_at'=>$q->createNamedParameter(time(),IQueryBuilder::PARAM_INT),
   'payload'=>$q->createNamedParameter(json_encode($data,JSON_THROW_ON_ERROR))
  ])->executeStatement();
  return $id;
 }
 public function history(string $uid,string $grantId,int $from,int $until,int $offset=0):array {
  if(!PlanShareData::validUid($uid)||!PlanShareData::validId($grantId)||$from<0||$until<=$from||$offset<0||$offset>100000)throw new InvalidArgumentException('Invalid history filter');
  $q=$this->db->getQueryBuilder();
  $q->select('id','revision','created_at','payload')->from('physio_sessions')
   ->where($q->expr()->eq('recipient',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('grant_id',$q->createNamedParameter($grantId)))
   ->andWhere($q->expr()->gte('created_at',$q->createNamedParameter($from,IQueryBuilder::PARAM_INT)))
   ->andWhere($q->expr()->lt('created_at',$q->createNamedParameter($until,IQueryBuilder::PARAM_INT)))
   ->orderBy('created_at','DESC')->addOrderBy('id','ASC')->setFirstResult($offset)->setMaxResults(101);
  $r=$q->executeQuery();$rows=[];
  try{while($row=$r->fetch(\PDO::FETCH_ASSOC)){
   $rows[]=array_merge(json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR),['id'=>$row['id'],'revision'=>(int)$row['revision'],'createdAt'=>(int)$row['created_at']]);
  }}finally{$r->closeCursor();}
  return ['items'=>array_slice($rows,0,100),'hasMore'=>count($rows)>100];
 }
}
