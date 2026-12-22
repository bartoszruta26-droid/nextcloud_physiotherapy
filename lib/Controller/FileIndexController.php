<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;

use OCA\NextcloudPhysiotherapy\Service\FileRegistry;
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
  private IRootFolder $files,private UserFileIndex $index,private FileRegistry $registry) {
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

 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function registry(string $module='',string $operation='list',string $id='',string $after='',array $ids=[]): JSONResponse {
  $user=$this->session->getUser();
  if (!$user) return $this->reply(['error'=>'authentication_required'],403);
  if (!in_array($module,FileRegistry::MODULES,true)) return $this->reply(['error'=>'invalid_module'],400);
  $uid=$user->getUID();
  try {
   if ($operation==='forget') {
    $this->registry->forget($uid,$module,$id);
    return $this->reply(['removed'=>true],200);
   }
   $folder=$this->files->getUserFolder($uid);
   if ($operation==='include') {
    $items=[];
    foreach (FileReferences::ids($ids) as $key) {
     $file=$this->index->resolve($folder,$key);
     $items[]=['id'=>$key,'status'=>$this->registry->includeFile($uid,$module,$file)];
    }
    return $this->reply(['items'=>$items],200);
   }
   if ($operation==='list') {
    return $this->reply($this->registry->page($uid,$module,$after,
     fn(string $key)=>$this->index->resolve($folder,$key)),200);
   }
   if ($operation!=='remember') return $this->reply(['error'=>'invalid_operation'],400);
   FileReferences::ids([$id]);
   $file=$this->index->resolve($folder,$id);
   if ($file['status']!=='available') return $this->reply(['error'=>'unavailable'],404);
   $this->registry->remember($uid,$module,$file);
   return $this->reply(['item'=>$file],200);
  } catch (\InvalidArgumentException $e) {
   return $this->reply(['error'=>'invalid_reference'],400);
  } catch (\Throwable $e) {
   return $this->reply(['error'=>'storage_unavailable'],503);
  }
 }
}
