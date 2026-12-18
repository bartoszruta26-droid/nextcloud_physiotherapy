<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\Notification\IManager;
use OCP\IDBConnection;
use Psr\Log\LoggerInterface;
final class TherapyNotification {
 public function __construct(private IManager $manager,private IDBConnection $db,private LoggerInterface $logger){}
 public function recorded(string $recipient,string $grantId,string $sessionId):void{
  try{
   $q=$this->db->getQueryBuilder();
   $q->select('g.owner')->from('physio_plan_grants','g')->innerJoin('g','physio_plans','p',$q->expr()->andX($q->expr()->eq('p.id','g.plan_id'),$q->expr()->eq('p.owner','g.owner')))->where($q->expr()->eq('g.id',$q->createNamedParameter($grantId)))->andWhere($q->expr()->eq('g.recipient',$q->createNamedParameter($recipient)))->andWhere($q->expr()->gt('g.expires_at',$q->createNamedParameter(time())));
   $result=$q->executeQuery();try{$row=$result->fetch(\PDO::FETCH_ASSOC);}finally{$result->closeCursor();}
   if(!$row||$row['owner']===$recipient)return;
   $n=$this->manager->createNotification();
   $n->setApp('nextcloud_physiotherapy')->setUser($row['owner'])->setDateTime(new \DateTime())->setObject('therapy_session',$sessionId)->setSubject('session_recorded');
   $this->manager->notify($n);
  }catch(\Throwable $e){$this->logger->warning('Physiotherapy notification delivery failed');}
 }
}
