<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

use OCA\NextcloudExerciseAtlas\Service\ExerciseStore as AtlasStore;
use OCP\App\IAppManager;
use OCP\IDBConnection;

final class PlanAtlas {
 public function __construct(private IAppManager $apps, private IDBConnection $db) {}

 public function owned(string $uid): array {
  if (!$this->apps->isEnabledForUser('nextcloud_exercise_atlas') || !class_exists(AtlasStore::class)) return [];
  return self::references((new AtlasStore($this->db))->list($uid));
 }

 public static function references(array $rows): array {
  $result=[];
  foreach ($rows as $row) {
   if (($row['editable']??false)!==true || !is_string($row['id']??null) || !preg_match('/^[a-f0-9]{32}$/D',$row['id'])) continue;
   // Separate source namespaces while retaining the snapshot and template ID format.
   $row['id']=substr(hash('sha256','nextcloud_exercise_atlas:'.$row['id']),0,32);
   $result[]=$row;
  }
  return $result;
 }
}
