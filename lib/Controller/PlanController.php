<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;
use InvalidArgumentException;
use OCA\NextcloudPhysiotherapy\Service\PlanStore;
use OCA\NextcloudPhysiotherapy\Service\PlanData;
use OCA\NextcloudPhysiotherapy\Service\ExerciseStore;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\IRequest;
use OCP\IUserSession;
final class PlanController extends Controller {
 public function __construct(IRequest $request,private IUserSession $session,private PlanStore $plans,private ExerciseStore $exercises){parent::__construct('nextcloud_physiotherapy',$request);}
 private function uid(): string{return $this->session->getUser()->getUID();}
 private function missing(): JSONResponse{return new JSONResponse(['error'=>'Not found'],404);}
 private function data(array $plan): array {
  // Only owned exercises can be copied into an independent plan snapshot.
  $owned=array_values(array_filter($this->exercises->list($this->uid()),static fn($e)=>$e['editable']===true));
  return PlanData::validate($plan,$owned);
 }
 #[NoAdminRequired]
 public function index(): JSONResponse{return new JSONResponse($this->plans->list($this->uid()));}
 #[NoAdminRequired]
 public function create(array $plan): JSONResponse {
  try{$data=$this->data($plan);}catch(InvalidArgumentException $e){return new JSONResponse(['error'=>$e->getMessage()],400);}
  return new JSONResponse(['id'=>$this->plans->create($this->uid(),$data)],201);
 }
 #[NoAdminRequired]
 public function update(string $id,array $plan): JSONResponse {
  if(!$this->plans->owns($this->uid(),$id))return $this->missing();
  try{$data=$this->data($plan);}catch(InvalidArgumentException $e){return new JSONResponse(['error'=>$e->getMessage()],400);}
  return $this->plans->update($this->uid(),$id,$data)?new JSONResponse(['ok'=>true]):$this->missing();
 }
 #[NoAdminRequired]
 public function delete(string $id): JSONResponse{return $this->plans->delete($this->uid(),$id)?new JSONResponse(['ok'=>true]):$this->missing();}
}