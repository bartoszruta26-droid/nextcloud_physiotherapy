<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;
use OCA\NextcloudPhysiotherapy\Service\TherapySessionStore;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\IRequest;
use OCP\IUserSession;
final class TherapySessionController extends Controller {
 public function __construct(IRequest $request,private IUserSession $session,private TherapySessionStore $store){parent::__construct('nextcloud_physiotherapy',$request);}
 private function reply(array $data,int $status=200):JSONResponse {
  $r=new JSONResponse($data,$status);$r->addHeader('Cache-Control','private, no-store');return $r;
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function record(string $id,string $requestId,array $session):JSONResponse {
  $uid=$this->session->getUser()?->getUID();
  if($uid===null)return $this->reply(['error'=>'Authentication required'],401);
  try{return $this->reply(['id'=>$this->store->record($uid,$id,$requestId,$session)]);}
  catch(\InvalidArgumentException $e){return $this->reply(['error'=>$e->getMessage()],400);}
  catch(\DomainException $e){return $this->reply(['error'=>'Plan unavailable or request conflict'],409);}
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function report(string $id,int $from,int $until):JSONResponse {
  $uid=$this->session->getUser()?->getUID();
  if($uid===null)return $this->reply(['error'=>'Authentication required'],401);
  try{return $this->reply($this->store->report($uid,$id,$from,$until));}
  catch(\InvalidArgumentException $e){return $this->reply(['error'=>$e->getMessage()],400);}
  catch(\DomainException $e){return $this->reply(['error'=>'Report unavailable'],409);}
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function timeline(string $id,int $from,int $until,string $period='week'):JSONResponse {
  $uid=$this->session->getUser()?->getUID();
  if($uid===null)return $this->reply(['error'=>'Authentication required'],401);
  try{return $this->reply($this->store->timeline($uid,$id,$from,$until,$period));}
  catch(\InvalidArgumentException $e){return $this->reply(['error'=>$e->getMessage()],400);}
  catch(\DomainException $e){return $this->reply(['error'=>'Report unavailable'],409);}
 }
}
