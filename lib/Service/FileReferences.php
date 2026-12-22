<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

final class FileReferences {
 public static function ids(array $ids): array {
  if (!$ids || count($ids)>50 || array_values($ids)!==$ids) {
   throw new \InvalidArgumentException('invalid_batch');
  }
  foreach ($ids as $id) {
   if (!is_string($id) || !preg_match('/^[1-9][0-9]{0,18}$/D',$id) || (string)(int)$id!==$id) {
    throw new \InvalidArgumentException('invalid_file_id');
   }
  }
  return array_values(array_unique($ids));
 }
}
