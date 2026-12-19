<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;

use OCA\NextcloudPhysiotherapy\Service\TherapySessionData;
use OCP\IDBConnection;

final class SessionResult {
 public function __construct(private IDBConnection $db){}

 public function find(string $uid,string $patient,string $session):array {
  $q=$this->db->getQueryBuilder();
  $q->select('s.id','s.payload','s.created_at','s.revision','l.plan_id')
   ->from('physio_patient_plan_links','l')
   ->innerJoin('l','physio_sessions','s',$q->expr()->andX(
    $q->expr()->eq('s.plan_id','l.grant_id'),
    $q->expr()->eq('s.owner','l.recipient'),
    $q->expr()->gte('s.created_at','l.created_at')))
   ->where($q->expr()->eq('l.owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('l.patient_id',$q->createNamedParameter($patient)))
   ->andWhere($q->expr()->eq('s.id',$q->createNamedParameter($session)));
  $r=$q->executeQuery();
  try{$row=$r->fetch(\PDO::FETCH_ASSOC);}finally{$r->closeCursor();}
  if(!$row)throw new \DomainException('Session unavailable');
  return $row;
 }
}
