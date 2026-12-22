<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

use OCP\Files\File;
use OCP\Files\Folder;
use OCP\Files\NotFoundException;
use OCP\Files\NotPermittedException;

final class UserFileIndex {
 public function resolve(Folder $folder,string $id): array {
  $missing = ['id'=>$id,'status'=>'unavailable'];
  try {
   $nodes = $folder->getById((int)$id);
   $node = count($nodes)===1 ? reset($nodes) : null;
   if (!$node instanceof File || !$node->isReadable() || (string)$node->getId()!==$id) {
    return $missing;
   }
   $relative = $folder->getRelativePath($node->getPath());
   if (!is_string($relative) || $relative==='') return $missing;
   return ['id'=>$id,'status'=>'available','name'=>$node->getName(),
    'location'=>hash('sha256',$relative),'version'=>hash('sha256',$node->getEtag())];
  } catch (NotFoundException | NotPermittedException $e) {
   return $missing;
  }
 }
}
