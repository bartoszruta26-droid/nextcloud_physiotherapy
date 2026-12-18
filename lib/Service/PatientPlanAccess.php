<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

use OCP\IDBConnection;
use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\App\IAppManager;
use OCP\IUserSession;

/** Owner-only integration boundary. Never exposes patient payloads to Physiotherapy. */
final class PatientPlanAccess {
 public function __construct(private IDBConnection $db,private IAppManager $apps,private IUserSession $session){}
 public function allows(string $uid,string $patientId):bool {
  if(!PlanShareData::validUid($uid)||!PlanShareData::validId($patientId))return false;
  $user=$this->session->getUser();
  if($user===null||$user->getUID()!==$uid||!$this->apps->isEnabledForUser('nextcloud_patients',$user))return false;
  $q=$this->db->getQueryBuilder();
  $q->select('id')->from('physio_patients')
   ->where($q->expr()->eq('id',$q->createNamedParameter($patientId)))
   ->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)))
   ->andWhere($q->expr()->eq('archived',$q->createNamedParameter(0,IQueryBuilder::PARAM_INT)));
  $result=$q->executeQuery();
  try{return $result->fetch(\PDO::FETCH_ASSOC)!==false;}
  finally{$result->closeCursor();}
 }
 /** Verify that a medical entry belongs to the same accessible patient. */
 public function allowsEntry(string $uid,string $patientId,string $entryId):bool {
  if(!PlanShareData::validId($entryId)||!$this->allows($uid,$patientId))return false;
  $q=$this->db->getQueryBuilder();
  $q->select('id')->from('physio_medical_entries')
   ->where($q->expr()->eq('id',$q->createNamedParameter($entryId)))
   ->andWhere($q->expr()->eq('patient_id',$q->createNamedParameter($patientId)))
   ->andWhere($q->expr()->eq('owner',$q->createNamedParameter($uid)));
  $result=$q->executeQuery();
  try{return $result->fetch(\PDO::FETCH_ASSOC)!==false;}
  finally{$result->closeCursor();}
 }
}
