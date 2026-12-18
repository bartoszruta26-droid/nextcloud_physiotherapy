<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\IDBConnection;
use InvalidArgumentException;
use DomainException;
final class SharedTherapySessionStore {
 public function __construct(private IDBConnection $db,private PlanShareStore $shares){}
 public function record(string $uid,string $grantId,string $requestId,array $input):string {
  foreach([$grantId,$requestId] as $id)if(!PlanShareData::validId($id))throw new InvalidArgumentException('Invalid identifier');
  $grant=$this->shares->read($uid,$grantId);
  if($grant===null)throw new DomainException('Grant unavailable');
  $data=TherapySessionData::validate($input,$grant['plan'],$grant['revision']);
  $payload=json_encode($data,JSON_THROW_ON_ERROR);
  $q=$this->db->getQueryBuilder();
  $q->select('id','plan_id','payload')->from('physio_sessions')->where($q->expr()->eq('owner',$q->createNamedParameter($uid)))->andWhere($q->expr()->eq('request_id',$q->createNamedParameter($requestId)));
  $r=$q->executeQuery();try{$existing=$r->fetch(\PDO::FETCH_ASSOC);}finally{$r->closeCursor();}
  if($existing!==false){
   if($existing['plan_id']!==$grantId||$existing['payload']!==$payload)throw new DomainException('Request conflict');
   return $existing['id'];
  }
  $id=bin2hex(random_bytes(16));
  $q=$this->db->getQueryBuilder();
  $values=['id'=>$id,'owner'=>$uid,'plan_id'=>$grantId,'request_id'=>$requestId,'revision'=>$grant['revision'],'status'=>$data['status'],'created_at'=>time(),'payload'=>$payload];
  $q->insert('physio_sessions')->values(array_map(fn($v)=>$q->createNamedParameter($v),$values))->executeStatement();
  return $id;
 }
}
