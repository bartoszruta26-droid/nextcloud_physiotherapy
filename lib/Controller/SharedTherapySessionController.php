<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;
use OCA\NextcloudPhysiotherapy\Service\SharedTherapySessionStore;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\IRequest;
use OCP\IUserSession;
final class SharedTherapySessionController extends Controller {
 public function __construct(IRequest $request,private IUserSession $session,private SharedTherapySessionStore $store){parent::__construct('nextcloud_physiotherapy',$request);}
 private function reply(array $data,int $status=200):JSONResponse{$r=new JSONResponse($data,$status);$r->addHeader('Cache-Control','private, no-store');return $r;}
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function record(string $id,string $requestId,array $session):JSONResponse{
  $user=$this->session->getUser();
  if($user===null||!$user->isEnabled())return $this->reply(['error'=>'Authentication required'],403);
  try{return $this->reply(['id'=>$this->store->record($user->getUID(),$id,$requestId,$session)]);}
  catch(\InvalidArgumentException $e){return $this->reply(['error'=>$e->getMessage()],400);}
  catch(\DomainException $e){return $this->reply(['error'=>'Grant unavailable or request conflict'],409);}
 }

 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function report(string $id,int $from,int $until,string $period='week'):JSONResponse {
  $user=$this->session->getUser();
  if($user===null||!$user->isEnabled())return $this->reply(['error'=>'Authentication required'],403);
  try{return $this->reply($this->store->report($user->getUID(),$id,$from,$until,$period));}
  catch(\InvalidArgumentException $e){return $this->reply(['error'=>$e->getMessage()],400);}
  catch(\DomainException $e){return $this->reply(['error'=>'Report unavailable'],409);}
 }
}
