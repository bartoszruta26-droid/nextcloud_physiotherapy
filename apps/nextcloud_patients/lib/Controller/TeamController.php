<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Controller;
use OCA\NextcloudPatients\Service\TeamGrantStore;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\IRequest;
final class TeamController extends Controller {
 public function __construct(IRequest $request,private TeamGrantStore $grants){parent::__construct('nextcloud_patients',$request);}
 private function reply(array $data,int $status=200):JSONResponse {
  $r=new JSONResponse($data,$status);$r->addHeader('Cache-Control','no-store');return $r;
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function index(string $id,int $offset=0):JSONResponse {
  try{return $this->reply($this->grants->listGrants($id,$offset));}
  catch(\InvalidArgumentException $e){return $this->reply(['error'=>'Invalid parameters'],400);}
  catch(\DomainException $e){return $this->reply(['error'=>'Unavailable'],404);}
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function grant(string $id,string $grantee,string $category,string $permission,int $expires):JSONResponse {
  try{$this->grants->grant($id,$grantee,$category,$permission,$expires);}
  catch(\InvalidArgumentException $e){return $this->reply(['error'=>'Invalid grant'],400);}
  catch(\DomainException $e){return $this->reply(['error'=>'Unavailable'],404);}
  return $this->reply(['ok'=>true]);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function revoke(string $id,string $grantee,string $category):JSONResponse {
  try{$this->grants->revoke($id,$grantee,$category);}
  catch(\InvalidArgumentException $e){return $this->reply(['error'=>'Invalid grant'],400);}
  catch(\DomainException $e){return $this->reply(['error'=>'Unavailable'],404);}
  return $this->reply(['ok'=>true]);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function transfer(string $id,string $recipient,int $revision):JSONResponse {
  try{return $this->reply($this->grants->transfer($id,$recipient,$revision));}
  catch(\InvalidArgumentException $e){return $this->reply(['error'=>'Invalid transfer'],400);}
  catch(\DomainException $e){return $this->reply(['error'=>'Unavailable or revision conflict'],409);}
 }
}
