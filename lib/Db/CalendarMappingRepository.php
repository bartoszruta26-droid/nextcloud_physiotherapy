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

 public function insert(string $calendarId, string $sessionId, string $uid, string $etag, int $sequence): void {
  $owner = $this->owner();
  $calendarId = $this->identifier($calendarId);
  $sessionId = $this->identifier($sessionId);
  if (!preg_match('/^physio-[a-f0-9]{32}$/D', $uid) || !preg_match('/^"[\x21\x23-\x7e]+"$/D', $etag) || $sequence < 0 || $sequence > 2147483647) {
   throw new InvalidArgumentException('Invalid mapping');
  }
  $qb = $this->db->getQueryBuilder();
  $qb->insert('physio_cal_map');
  $values = [
   'owner_id' => $owner,
   'scope_key' => hash('sha256', json_encode([$calendarId, $sessionId], JSON_THROW_ON_ERROR)),
   'uid_key' => hash('sha256', json_encode([$calendarId, $uid], JSON_THROW_ON_ERROR)),
   'calendar_id' => $calendarId,
   'session_id' => $sessionId,
   'event_uid' => $uid,
   'etag' => $etag,
  ];
  foreach ($values as $column => $value) {
   $qb->setValue($column, $qb->createNamedParameter($value));
  }
  $qb->setValue('sequence_no', $qb->createNamedParameter($sequence, \OCP\DB\QueryBuilder\IQueryBuilder::PARAM_INT));
  $qb->executeStatement();
 }

 private function conditionalQuery(string $calendarId, string $sessionId, string $expectedEtag, int $expectedSequence): \OCP\DB\QueryBuilder\IQueryBuilder {
  $owner = $this->owner();
  $calendarId = $this->identifier($calendarId);
  $sessionId = $this->identifier($sessionId);
  if (!preg_match('/^"[\x21\x23-\x7e]+"$/D', $expectedEtag) || $expectedSequence < 0 || $expectedSequence > 2147483647) {
   throw new InvalidArgumentException('Invalid precondition');
  }
  $qb = $this->db->getQueryBuilder();
  $qb->where($qb->expr()->eq('owner_id', $qb->createNamedParameter($owner)))
   ->andWhere($qb->expr()->eq('scope_key', $qb->createNamedParameter(hash('sha256', json_encode([$calendarId, $sessionId], JSON_THROW_ON_ERROR)))))
   ->andWhere($qb->expr()->eq('etag', $qb->createNamedParameter($expectedEtag)))
   ->andWhere($qb->expr()->eq('sequence_no', $qb->createNamedParameter($expectedSequence, \OCP\DB\QueryBuilder\IQueryBuilder::PARAM_INT)));
  return $qb;
 }

 public function update(string $calendarId, string $sessionId, string $expectedEtag, int $expectedSequence, string $etag, int $sequence): bool {
  if (!preg_match('/^"[\x21\x23-\x7e]+"$/D', $etag) || $sequence < $expectedSequence || $sequence > 2147483647) {
   throw new InvalidArgumentException('Invalid mapping update');
  }
  if ($etag === $expectedEtag && $sequence === $expectedSequence) {
   throw new InvalidArgumentException('No mapping change');
  }
  $qb = $this->conditionalQuery($calendarId, $sessionId, $expectedEtag, $expectedSequence);
  $qb->update('physio_cal_map')
   ->set('etag', $qb->createNamedParameter($etag))
   ->set('sequence_no', $qb->createNamedParameter($sequence, \OCP\DB\QueryBuilder\IQueryBuilder::PARAM_INT));
  return $qb->executeStatement() === 1;
 }

 public function remove(string $calendarId, string $sessionId, string $expectedEtag, int $expectedSequence): bool {
  $qb = $this->conditionalQuery($calendarId, $sessionId, $expectedEtag, $expectedSequence);
  $qb->delete('physio_cal_map');
  return $qb->executeStatement() === 1;
 }

 public function afterId(string $calendarId, int $after = 0, int $limit = 100): array {
  $owner = $this->owner();
  $calendarId = $this->identifier($calendarId);
  if ($after < 0 || $limit < 1 || $limit > 100) {
   throw new InvalidArgumentException('Invalid cursor');
  }
  $qb = $this->db->getQueryBuilder();
  $qb->select('id', 'calendar_id', 'session_id', 'event_uid', 'etag', 'sequence_no')
   ->from('physio_cal_map')
   ->where($qb->expr()->eq('owner_id', $qb->createNamedParameter($owner)))
   ->andWhere($qb->expr()->eq('calendar_id', $qb->createNamedParameter($calendarId)))
   ->andWhere($qb->expr()->gt('id', $qb->createNamedParameter($after, \OCP\DB\QueryBuilder\IQueryBuilder::PARAM_INT)))
   ->orderBy('id', 'ASC')->setMaxResults($limit);
  $result = $qb->executeQuery();
  $items = [];
  $cursor = $after;
  try {
   while (($row = $result->fetchAssociative()) !== false) {
    $cursor = (int)$row['id'];
    if ($row['calendar_id'] !== $calendarId) {
     continue;
    }
    $items[] = ['calendarId' => $row['calendar_id'], 'sessionId' => $row['session_id'], 'uid' => $row['event_uid'], 'etag' => $row['etag'], 'sequence' => (int)$row['sequence_no']];
   }
   return ['items' => $items, 'nextCursor' => $cursor === $after ? null : $cursor];
  } finally {
   $result->closeCursor();
  }
 }

 public function forCalendar(string $calendarId, int $limit = 100, int $offset = 0): array {
  $owner = $this->owner();
  $calendarId = $this->identifier($calendarId);
  if ($limit < 1 || $limit > 100 || $offset < 0) {
   throw new InvalidArgumentException('Invalid pagination');
  }
  $qb = $this->db->getQueryBuilder();
  $qb->select('calendar_id', 'session_id', 'event_uid', 'etag', 'sequence_no')
   ->from('physio_cal_map')
   ->where($qb->expr()->eq('owner_id', $qb->createNamedParameter($owner)))
   ->andWhere($qb->expr()->eq('calendar_id', $qb->createNamedParameter($calendarId)))
   ->orderBy('id', 'ASC')
   ->setMaxResults($limit)
   ->setFirstResult($offset);
  $result = $qb->executeQuery();
  $items = [];
  try {
   while (($row = $result->fetchAssociative()) !== false) {
    if ($row['calendar_id'] !== $calendarId) {
     continue;
    }
    $items[] = ['calendarId' => $row['calendar_id'], 'sessionId' => $row['session_id'], 'uid' => $row['event_uid'], 'etag' => $row['etag'], 'sequence' => (int)$row['sequence_no']];
   }
   return $items;
  } finally {
   $result->closeCursor();
  }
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
