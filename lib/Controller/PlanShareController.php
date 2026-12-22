<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;
use InvalidArgumentException;
use OCA\NextcloudPhysiotherapy\Service\PlanShareData;
use OCA\NextcloudPhysiotherapy\Service\PlanShareStore;
use OCA\NextcloudPhysiotherapy\Service\NativeAccountPlanPolicy;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\IRequest;
use OCP\IUserSession;
final class PlanShareController extends Controller {
 public function __construct(IRequest $request,private IUserSession $session,private NativeAccountPlanPolicy $policy,private PlanShareStore $store,
  private \OCA\NextcloudPhysiotherapy\Service\GuestAccessService $accounts,
  private \OCA\NextcloudPhysiotherapy\Service\GuestWelcome $welcome){parent::__construct('nextcloud_physiotherapy',$request);}
 private function uid():?string{
  $user=$this->session->getUser();
  return $user!==null&&$user->isEnabled()&&PlanShareData::validUid($user->getUID())?$user->getUID():null;
 }
 private function reply(array $data,int $status=200):JSONResponse{$r=new JSONResponse($data,$status);$r->addHeader('Cache-Control','no-store');return $r;}
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function create(string $planId,string $recipient,int $days,int $revision,bool $inviteGuest=false):JSONResponse{
  if($this->uid()===null)return $this->reply([],403);
  try{
   if(!PlanShareData::validId($planId)||$revision<1)throw new InvalidArgumentException();
   $uid=$this->policy->authorize($recipient,$days,time());
   if($inviteGuest && !$this->accounts->matchesGuest($recipient))return $this->reply([],403);
   $data=$this->store->create($uid,$planId,$recipient,$days,$revision);
  }
  catch(InvalidArgumentException $e){return $this->reply(['error'=>'Invalid share parameters'],400);}
  if($data!==null && $inviteGuest){
   try {
    $this->welcome->send($uid,$recipient,$days);
    $data['welcomeShared']=true;
   } catch(\Throwable $error) {
    $data['welcomeShared']=false;
   }
  }
  return $data===null?$this->reply(['error'=>'Plan unavailable or revision conflict'],409):$this->reply($data,201);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function incoming(int $offset=0):JSONResponse{
  $uid=$this->uid();if($uid===null)return $this->reply([],403);
  if($offset<0||$offset>100000)return $this->reply(['error'=>'Invalid offset'],400);
  return $this->reply($this->store->incoming($uid,$offset));
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function outgoing(string $planId):JSONResponse{
  $uid=$this->uid();if($uid===null)return $this->reply([],403);
  return PlanShareData::validId($planId)?$this->reply($this->store->outgoing($uid,$planId)):$this->reply(['error'=>'Invalid ID'],400);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function read(string $id):JSONResponse{
  $uid=$this->uid();if($uid===null)return $this->reply([],403);
  $data=PlanShareData::validId($id)?$this->store->read($uid,$id):null;
  return $data===null?$this->reply(['error'=>'Not found'],404):$this->reply($data);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function revoke(string $id):JSONResponse{
  $uid=$this->uid();if($uid===null)return $this->reply([],403);
  return PlanShareData::validId($id)&&$this->store->revoke($uid,$id)?$this->reply(['ok'=>true]):$this->reply(['error'=>'Not found'],404);
 }
}
