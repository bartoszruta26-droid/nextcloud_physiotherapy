<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;

use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\IRequest;
use OCP\IUserSession;
use OCP\IURLGenerator;
use OCA\NextcloudPhysiotherapy\Service\PublicPlanPreview;
use OCA\NextcloudPhysiotherapy\Service\PublicPlanFileExport;
use OCP\Files\NotPermittedException;

final class PublicPlanController extends Controller {
 public function __construct(IRequest $request, private IUserSession $session, private PublicPlanPreview $preview, private PublicPlanFileExport $fileExport, private IURLGenerator $urls) {
  parent::__construct('nextcloud_physiotherapy', $request);
 }

 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function preview(string $planId, int $revision): JSONResponse {
  $user = $this->session->getUser();
  if ($user === null || !$user->isEnabled()) {
   return PublicPlanResponse::json([], 403);
  }
  try {
   return PublicPlanResponse::json($this->preview->prepare($user->getUID(), $planId, $revision));
  } catch (\InvalidArgumentException $e) {
   return PublicPlanResponse::json(['error' => 'Plan unavailable or changed'], 400);
  }
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function saveFile(string $planId,int $revision,string $reviewDigest,bool $reviewed=false):JSONResponse {
  $user=$this->session->getUser();
  if($user===null||!$user->isEnabled())return PublicPlanResponse::json([],403);
  try{
   $saved=$this->fileExport->saveText($user->getUID(),$planId,$revision,$reviewDigest,$reviewed);
   $saved['fileUrl']=$this->urls->linkToRoute('files.view.showFile',['fileid'=>$saved['fileId']]);
   if ($saved['fileUrl'] === '') {
    // NC 27 can return an empty URL for the Files app route.
    $saved['fileUrl'] = $this->urls->getAbsoluteURL('/index.php/f/' . (int)$saved['fileId']);
   }
   return PublicPlanResponse::json($saved,201);
  }catch(\InvalidArgumentException $e){
   return PublicPlanResponse::json(['error'=>'Review unavailable or changed'],400);
  }catch(NotPermittedException $e){
   return PublicPlanResponse::json(['error'=>'File creation not permitted'],403);
  }
 }
}
