<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\IDBConnection;
use InvalidArgumentException;
use DomainException;
final class TherapySessionStore {
 public function __construct(private IDBConnection $db,private PlanStore $plans){}
 // Internal service: uid must come from the authenticated session, never request data.
 public function record(string $uid,string $planId,string $requestId,array $input):string {
  foreach([$planId,$requestId] as $id)if(!preg_match('/^[a-f0-9]{32}$/D',$id))throw new InvalidArgumentException('Invalid identifier');
  $plan=$this->plans->find($uid,$planId);
  if($plan===null)throw new DomainException('Plan unavailable');
  $data=TherapySessionData::validate($input,$plan['data'],$plan['revision']);
  $payload=json_encode($data,JSON_THROW_ON_ERROR);
  $q=$this->db->getQueryBuilder();
  $q->select('id','plan_id','payload')->from('physio_sessions')->where($q->expr()->eq('owner',$q->createNamedParameter($uid)))->andWhere($q->expr()->eq('request_id',$q->createNamedParameter($requestId)));
  $r=$q->executeQuery();try{$existing=$r->fetch(\PDO::FETCH_ASSOC);}finally{$r->closeCursor();}
  if($existing!==false){
   if($existing['plan_id']!==$planId||$existing['payload']!==$payload)throw new DomainException('Request identifier conflict');
   return $existing['id'];
  }
  $id=bin2hex(random_bytes(16));$q=$this->db->getQueryBuilder();
  $values=['id'=>$id,'owner'=>$uid,'plan_id'=>$planId,'request_id'=>$requestId,'revision'=>$plan['revision'],'status'=>$data['status'],'created_at'=>time(),'payload'=>$payload];
  $q->insert('physio_sessions')->values(array_map(fn($v)=>$q->createNamedParameter($v),$values))->executeStatement();
  return $id;
 }
 public function report(string $uid,string $planId,int $from,int $until):array {
  if($from<0||$until<=$from||$until-$from>366*86400)throw new InvalidArgumentException('Invalid report period');
  if(!$this->plans->owns($uid,$planId))throw new DomainException('Plan unavailable');
  $q=$this->db->getQueryBuilder();
  $q->select('payload')->from('physio_sessions')->where($q->expr()->eq('owner',$q->createNamedParameter($uid)))->andWhere($q->expr()->eq('plan_id',$q->createNamedParameter($planId)))->andWhere($q->expr()->gte('created_at',$q->createNamedParameter($from)))->andWhere($q->expr()->lt('created_at',$q->createNamedParameter($until)))->setMaxResults(10001);
  $r=$q->executeQuery();
  try{
   $sessions=(function()use($r){$n=0;while($row=$r->fetch(\PDO::FETCH_ASSOC)){if(++$n>10000)throw new DomainException('Report period too dense');yield json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);}})();
   return TherapySessionData::summarize($sessions);
  }finally{$r->closeCursor();}
 }
 public function timeline(string $uid,string $planId,int $from,int $until,string $period):array {
  if($from<0||$until<=$from||$until-$from>366*86400||!in_array($period,['week','month'],true))throw new InvalidArgumentException('Invalid timeline period');
  if(!$this->plans->owns($uid,$planId))throw new DomainException('Plan unavailable');
  $q=$this->db->getQueryBuilder();
  $q->select('payload','created_at')->from('physio_sessions')->where($q->expr()->eq('owner',$q->createNamedParameter($uid)))->andWhere($q->expr()->eq('plan_id',$q->createNamedParameter($planId)))->andWhere($q->expr()->gte('created_at',$q->createNamedParameter($from)))->andWhere($q->expr()->lt('created_at',$q->createNamedParameter($until)))->orderBy('created_at','ASC')->setMaxResults(10001);
  $r=$q->executeQuery();$groups=[];$n=0;
  try{while($row=$r->fetch(\PDO::FETCH_ASSOC)){
   if(++$n>10000)throw new DomainException('Report period too dense');
   $key=gmdate($period==='week'?'o-\WW':'Y-m',(int)$row['created_at']);
   $groups[$key][]=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);
  }}finally{$r->closeCursor();}
  $result=[];foreach($groups as $key=>$sessions)$result[]=['period'=>$key,'statistics'=>TherapySessionData::summarize($sessions)];
  return ['timezone'=>'UTC','granularity'=>$period,'from'=>$from,'until'=>$until,'periods'=>$result];
 }
}
