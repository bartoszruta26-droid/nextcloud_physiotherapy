<?php
declare(strict_types=1);

namespace OCA\NextcloudPhysiotherapy\Db;

use OCP\IDBConnection;
use OCP\IUserSession;
use RuntimeException;
use InvalidArgumentException;

final class CalendarMappingRepository {
 public function __construct(private IDBConnection $db, private IUserSession $session) {}

 private function owner(): string {
  $user = $this->session->getUser();
  if ($user === null) {
   throw new RuntimeException('Authentication required');
  }
  return $user->getUID();
 }

 private function identifier(string $value): string {
  if (trim($value) === '' || strlen($value) > 128 || preg_match('/[\x00-\x1f\x7f]/', $value)) {
   throw new InvalidArgumentException('Invalid identifier');
  }
  return $value;
 }

 public function find(string $calendarId, string $sessionId): ?array {
  $owner = $this->owner();
  $calendarId = $this->identifier($calendarId);
  $sessionId = $this->identifier($sessionId);
  $qb = $this->db->getQueryBuilder();
  $qb->select('calendar_id', 'session_id', 'event_uid', 'etag', 'sequence_no')
   ->from('physio_cal_map')
   ->where($qb->expr()->eq('owner_id', $qb->createNamedParameter($owner)))
   ->andWhere($qb->expr()->eq('scope_key', $qb->createNamedParameter(hash('sha256', json_encode([$calendarId, $sessionId], JSON_THROW_ON_ERROR)))))
   ->setMaxResults(1);
  $result = $qb->executeQuery();
  try {
   $row = $result->fetchAssociative();
   if ($row === false || $row['calendar_id'] !== $calendarId || $row['session_id'] !== $sessionId) {
    return null;
   }
   return ['calendarId' => $row['calendar_id'], 'sessionId' => $row['session_id'], 'uid' => $row['event_uid'], 'etag' => $row['etag'], 'sequence' => (int)$row['sequence_no']];
  } finally {
   $result->closeCursor();
  }
 }
}
