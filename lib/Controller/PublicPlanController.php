<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\DataResponse;
use OCP\IRequest;
use OCP\IUserSession;
use OCA\NextcloudPhysiotherapy\Service\PublicPlanPreview;
final class PublicPlanController extends Controller {
 public function __construct(string $appName,IRequest $request,private IUserSession $session,private PublicPlanPreview $preview){
  parent::__construct($appName,$request);
 }
 /** @NoAdminRequired */
 public function preview(string $planId,int $revision):DataResponse {
  $user=$this->session->getUser();
  if($user===null||!$user->isEnabled())return new DataResponse([],403);
  try{return new DataResponse($this->preview->prepare($user->getUID(),$planId,$revision));}
  catch(\InvalidArgumentException $e){return new DataResponse(['error'=>'Plan unavailable or changed'],400);}
 }
}
