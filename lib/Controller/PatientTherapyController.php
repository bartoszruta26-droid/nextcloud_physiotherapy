<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;
use OCP\IUserSession;
use OCP\IGroupManager;
use OCA\NextcloudPhysiotherapy\Service\PatientPlanLinkStore;
final class PatientTherapyController extends Controller {
 public function __construct(IRequest $request,private IUserSession $session,private IGroupManager $groups,private PatientPlanLinkStore $links,private \OCA\NextcloudPhysiotherapy\Service\ProgramHandoff $handoffs){parent::__construct('nextcloud_physiotherapy',$request);}
 private function uid(bool $write=false):?string {
  $u=$this->session->getUser();
  if(!$u||!$u->isEnabled())return null;
  $id=$u->getUID();
  if(!$this->groups->isInGroup($id,'physio-clinicians'))return null;
  if($write&&($this->groups->isInGroup($id,'physio-patients-readonly')||$this->groups->isInGroup($id,'physio-patients-documentation')||$this->groups->isInGroup($id,'physio-readonly')||$this->groups->isInGroup($id,'physio-documentation')))return null;
  return $id;
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function handoff(string $id,string $action,string $peer='',string $program='',int $revision=0,string $code=''):JSONResponse {
  $uid=$this->uid(true);
  if(!$uid)return PublicPlanResponse::json([],403);
  try{
   if($action==='offer')return PublicPlanResponse::json(['code'=>$this->handoffs->offer($uid,$id,$program,$revision,$peer)],201);
   if($action==='accept')return PublicPlanResponse::json(['id'=>$this->handoffs->accept($uid,$id,$peer,$code)],201);
   if($action==='cancel'){
    $this->handoffs->cancel($uid,$program);
    return PublicPlanResponse::json(['ok'=>true]);
   }
   return PublicPlanResponse::json([],400);
  }catch(\DomainException|\InvalidArgumentException $e){return PublicPlanResponse::json([],409);}
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function start(string $id,string $source,int $revision,string $title,string $visitId="",string $resultId="",array $resultIds=[]):JSONResponse {
  $uid=$this->uid(true);if($uid===null)return PublicPlanResponse::json([],403);
  try{return PublicPlanResponse::json(['id'=>$this->links->start($uid,$id,$source,$revision,$title,$visitId,$resultId,$resultIds)],201);}
  catch(\InvalidArgumentException $e){return PublicPlanResponse::json([],400);}
  catch(\DomainException $e){return PublicPlanResponse::json([],404);}
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function activePrograms(string $id,int $offset=0):JSONResponse {
  $uid=$this->uid();if($uid===null)return PublicPlanResponse::json([],403);
  try{return PublicPlanResponse::json($this->links->activePrograms($uid,$id,$offset));}
  catch(\InvalidArgumentException $e){return PublicPlanResponse::json([],400);}
  catch(\DomainException $e){return PublicPlanResponse::json([],404);}
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function history(string $id,int $offset=0):JSONResponse {
  $uid=$this->uid();if($uid===null)return PublicPlanResponse::json([],403);
  try{return PublicPlanResponse::json($this->links->history($uid,$id,$offset));}
  catch(\InvalidArgumentException $e){return PublicPlanResponse::json([],400);}
  catch(\DomainException $e){return PublicPlanResponse::json([],404);}
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function link(string $id,string $grantId,string $confirmedRecipient):JSONResponse {
  $uid=$this->uid(true);if($uid===null)return PublicPlanResponse::json([],403);
  try{$this->links->link($uid,$id,$grantId,$confirmedRecipient);return PublicPlanResponse::json(['ok'=>true],201);}
  catch(\InvalidArgumentException $e){return PublicPlanResponse::json([],400);}
  catch(\DomainException $e){return PublicPlanResponse::json([],404);}
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function plans(string $id,int $offset=0):JSONResponse {
  $uid=$this->uid();if($uid===null)return PublicPlanResponse::json([],403);
  try{return PublicPlanResponse::json($this->links->list($uid,$id,$offset));}
  catch(\InvalidArgumentException $e){return PublicPlanResponse::json([],400);}
  catch(\DomainException $e){return PublicPlanResponse::json([],404);}
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function periodReport(string $id,string $period,string $date,string $zone):JSONResponse {
  $uid=$this->uid();if($uid===null)return PublicPlanResponse::json([],403);
  try{return PublicPlanResponse::json($this->links->report($uid,$id,$period,$date,$zone));}
  catch(\InvalidArgumentException $e){return PublicPlanResponse::json([],400);}
  catch(\DomainException $e){return PublicPlanResponse::json([],404);}
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function sessions(string $id,int $offset=0):JSONResponse {
  $uid=$this->uid();if($uid===null)return PublicPlanResponse::json([],403);
  try{return PublicPlanResponse::json($this->links->sessions($uid,$id,$offset));}
  catch(\InvalidArgumentException $e){return PublicPlanResponse::json([],400);}
  catch(\DomainException $e){return PublicPlanResponse::json([],404);}
 }
}
