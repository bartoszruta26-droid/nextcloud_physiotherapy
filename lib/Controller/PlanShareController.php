<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;
use InvalidArgumentException;
use OCA\NextcloudPhysiotherapy\Service\PlanShareData;
use OCA\NextcloudPhysiotherapy\Service\PlanShareStore;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\IRequest;
use OCP\IUserSession;
use OCP\IUserManager;
final class PlanShareController extends Controller {
 public function __construct(IRequest $request,private IUserSession $session,private IUserManager $users,private PlanShareStore $store){parent::__construct('nextcloud_physiotherapy',$request);}
 private function uid():string{return $this->session->getUser()->getUID();}
 private function reply(array $data,int $status=200):JSONResponse{$r=new JSONResponse($data,$status);$r->addHeader('Cache-Control','no-store');return $r;}
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function create(string $planId,string $recipient,int $days,int $revision):JSONResponse{
  try{if(!PlanShareData::validId($planId)||$revision<1)throw new InvalidArgumentException();$uid=$this->uid();PlanShareData::recipient($uid,$recipient);PlanShareData::expires($days,time());$target=$this->users->get($recipient);if($target===null||!$target->isEnabled())throw new InvalidArgumentException();$data=$this->store->create($uid,$planId,$recipient,$days,$revision);}
  catch(InvalidArgumentException $e){return $this->reply(['error'=>'Invalid share parameters'],400);}
  return $data===null?$this->reply(['error'=>'Plan unavailable or revision conflict'],409):$this->reply($data,201);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function incoming(int $offset=0):JSONResponse{
  if($offset<0||$offset>100000)return $this->reply(['error'=>'Invalid offset'],400);
  return $this->reply($this->store->incoming($this->uid(),$offset));
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function outgoing(string $planId):JSONResponse{return PlanShareData::validId($planId)?$this->reply($this->store->outgoing($this->uid(),$planId)):$this->reply(['error'=>'Invalid ID'],400);}
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function read(string $id):JSONResponse{
  $data=PlanShareData::validId($id)?$this->store->read($this->uid(),$id):null;
  return $data===null?$this->reply(['error'=>'Not found'],404):$this->reply($data);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function revoke(string $id):JSONResponse{return PlanShareData::validId($id)&&$this->store->revoke($this->uid(),$id)?$this->reply(['ok'=>true]):$this->reply(['error'=>'Not found'],404);}
}
