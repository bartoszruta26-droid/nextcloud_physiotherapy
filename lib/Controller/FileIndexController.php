<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;

use OCA\NextcloudPhysiotherapy\Service\FileReferences;
use OCA\NextcloudPhysiotherapy\Service\UserFileIndex;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\Files\IRootFolder;
use OCP\IRequest;
use OCP\IUserSession;

final class FileIndexController extends Controller {
 public function __construct(IRequest $request,private IUserSession $session,
  private IRootFolder $files,private UserFileIndex $index) {
  parent::__construct('nextcloud_physiotherapy',$request);
 }

 private function reply(array $data,int $status): JSONResponse {
  return new JSONResponse(['apiVersion'=>1]+$data,$status,['Cache-Control'=>'private, no-store']);
 }

 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function resolve(array $ids=[]): JSONResponse {
  $user=$this->session->getUser();
  if (!$user) return $this->reply(['error'=>'authentication_required'],403);
  try {
   $ids=FileReferences::ids($ids);
  } catch (\InvalidArgumentException $e) {
   return $this->reply(['error'=>$e->getMessage()],400);
  }
  try {
   $folder=$this->files->getUserFolder($user->getUID());
   $items=[];
   foreach ($ids as $id) $items[]=$this->index->resolve($folder,$id);
   return $this->reply(['items'=>$items],200);
  } catch (\Throwable $e) {
   return $this->reply(['error'=>'storage_unavailable'],503);
  }
 }
}
