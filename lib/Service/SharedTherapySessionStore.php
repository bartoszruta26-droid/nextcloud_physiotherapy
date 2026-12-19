<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\IDBConnection;
use InvalidArgumentException;
use DomainException;
final class SharedTherapySessionStore {
 public function __construct(private IDBConnection $db,private PlanShareStore $shares,private ?TherapyNotification $notifications=null){}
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
  $this->notifications?->recorded($uid,$grantId,$id);
  return $id;
 }

 public function report(string $therapist,string $grantId,int $from,int $until,string $period='week'):array {
  if(!PlanShareData::validId($grantId)||$from<0||$until<=$from||$until-$from>366*86400||!in_array($period,['week','month'],true))throw new InvalidArgumentException('Invalid report parameters');
  $q=$this->db->getQueryBuilder();
  $q->select('g.id')->from('physio_plan_grants','g')->innerJoin('g','physio_plans','p',$q->expr()->andX($q->expr()->eq('p.id','g.plan_id'),$q->expr()->eq('p.owner','g.owner')))->where($q->expr()->eq('g.id',$q->createNamedParameter($grantId)))->andWhere($q->expr()->eq('g.owner',$q->createNamedParameter($therapist)));
  $r=$q->executeQuery();try{$allowed=$r->fetch(\PDO::FETCH_ASSOC)!==false;}finally{$r->closeCursor();}
  if(!$allowed)throw new DomainException('Report unavailable');
  $q=$this->db->getQueryBuilder();
  $q->select('s.payload','s.created_at')->from('physio_sessions','s')
   ->innerJoin('s','physio_plan_grants','g',$q->expr()->andX($q->expr()->eq('s.plan_id','g.id'),$q->expr()->eq('s.owner','g.recipient')))
   ->innerJoin('g','physio_plans','p',$q->expr()->andX($q->expr()->eq('p.id','g.plan_id'),$q->expr()->eq('p.owner','g.owner')))
   ->where($q->expr()->eq('g.id',$q->createNamedParameter($grantId)))
   ->andWhere($q->expr()->eq('g.owner',$q->createNamedParameter($therapist)))
   ->andWhere($q->expr()->gte('s.created_at',$q->createNamedParameter($from)))
   ->andWhere($q->expr()->lt('s.created_at',$q->createNamedParameter($until)))
   ->orderBy('s.created_at','ASC')->setMaxResults(10001);
  $r=$q->executeQuery();$groups=[];$all=[];
  try{while($row=$r->fetch(\PDO::FETCH_ASSOC)){
   if(count($all)>=10000)throw new DomainException('Report period too dense');
   $data=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);
   $all[]=$data;$groups[gmdate($period==='week'?'o-\\WW':'Y-m',(int)$row['created_at'])][]=$data;
  }}finally{$r->closeCursor();}
  $timeline=[];foreach($groups as $key=>$sessions)$timeline[]=['period'=>$key,'statistics'=>TherapySessionData::summarize($sessions)];
  return ['timezone'=>'UTC','from'=>$from,'until'=>$until,'granularity'=>$period,'statistics'=>TherapySessionData::summarize($all),'periods'=>$timeline];
 }
}
