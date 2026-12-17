<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;

use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\Files\File;
use OCP\Files\IRootFolder;
use OCP\IRequest;
use OCP\IUserSession;
use OCP\Share\IManager;
use OCP\Share\IShare;

final class PlanLinkController extends Controller {
 public function __construct(IRequest $request,private IUserSession $session,private IRootFolder $root,private IManager $shares){
  parent::__construct('nextcloud_physiotherapy',$request);
 }

 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function status(string $name,int $fileId):JSONResponse {
  $user=$this->session->getUser();
  if(!$user || !$user->isEnabled() || $fileId<=0 || !preg_match('/^konspekt-cwiczen-[a-f0-9]{16}\.txt$/D',$name)){
   return PublicPlanResponse::json([],403);
  }
  $uid=$user->getUID();
  try {
   $file=$this->root->getUserFolder($uid)->get($name);
   if(!($file instanceof File) || $file->getId()!==$fileId || $file->getOwner()?->getUID()!==$uid){
    return PublicPlanResponse::json([],404);
   }
   // Only direct links created by this owner. Never return tokens or password hashes.
   $links=$this->shares->getSharesBy($uid,IShare::TYPE_LINK,$file,false,101);
   if(count($links)>100)return PublicPlanResponse::json([],409);
   return PublicPlanResponse::json(\OCA\NextcloudPhysiotherapy\Service\PlanLinkSummary::counts($links,$uid,$fileId,IShare::TYPE_LINK,time()));
  } catch(\Throwable $e){
   return PublicPlanResponse::json([],503);
  }
 }
}
