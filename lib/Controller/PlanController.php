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
 public function __construct(IRequest $request,private IUserSession $session,private PlanStore $plans,private ExerciseStore $exercises,private \OCA\NextcloudPhysiotherapy\Service\PlanAtlas $atlas,private \OCA\NextcloudPhysiotherapy\Service\PatientPlanStore $patientPlans){parent::__construct('nextcloud_physiotherapy',$request);}
 private function uid(): string{return $this->session->getUser()->getUID();}
 /**
  * @NoAdminRequired
  */
 #[NoAdminRequired]
 public function recommendations(): JSONResponse {
  $result = [];
  $fields = array_flip(['title','sets','repetitions','durationSeconds','restSeconds','precautions']);
  foreach ($this->plans->list($this->uid()) as $plan) {
   $result[] = [
    'id' => $plan['id'],
    'title' => $plan['title'],
    'revision' => $plan['revision'],
    'items' => array_map(static fn(array $item): array => array_intersect_key($item, $fields), $plan['items']),
   ];
  }
  $response = new JSONResponse($result);
  $response->addHeader('Cache-Control', 'private, no-store');
  return $response;
 }
 private function missing(): JSONResponse{return new JSONResponse(['error'=>'Not found'],404);}
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function atlas(): JSONResponse {
  return new JSONResponse($this->atlas->owned($this->uid()));
 }
 private function data(array $plan,array $saved=[]): array {
  // Only owned exercises can be copied into an independent plan snapshot.
  $owned=array_values(array_filter($this->exercises->list($this->uid()),static fn($e)=>$e['editable']===true));
  $local=array_column($owned,null,'id');
  if (is_array($plan['items']??null) && count($plan['items'])<=100) {
   foreach ($plan['items'] as $item) {
    if (is_array($item) && !array_key_exists('sourceIndex',$item) && is_string($item['exerciseId']??null) && !isset($local[$item['exerciseId']])) {
     $owned=array_merge($owned,$this->atlas->owned($this->uid()));
     break;
    }
   }
  }
  return PlanData::validate($plan,$owned,$saved);
 }
 #[NoAdminRequired]
 public function index(): JSONResponse{return new JSONResponse($this->plans->list($this->uid()));}
 #[NoAdminRequired]
 public function create(array $plan): JSONResponse {
  try{$data=$this->data($plan);}catch(InvalidArgumentException $e){return new JSONResponse(['error'=>$e->getMessage()],400);}
  return new JSONResponse(['id'=>$this->plans->create($this->uid(),$data),'revision'=>1],201);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function createForPatient(string $patientId,array $plan): JSONResponse {
  $user=$this->session->getUser();
  if($user===null||!$user->isEnabled())return new JSONResponse([],403);
  try{$data=$this->data($plan);}catch(InvalidArgumentException $e){return new JSONResponse(['error'=>$e->getMessage()],400);}
  $id=$this->patientPlans->createForPatient($user->getUID(),$patientId,$data);
  $response=$id===null?$this->missing():new JSONResponse(['id'=>$id,'revision'=>1],201);
  $response->addHeader('Cache-Control','private, no-store');return $response;
 }
 #[NoAdminRequired]
 public function update(string $id,array $plan,int $revision=0): JSONResponse {
  $saved=$this->plans->find($this->uid(),$id);if($saved===null)return $this->missing();
  if($revision<1||$revision>=2147483647||$revision!==$saved['revision'])return new JSONResponse(['error'=>'Revision conflict'],409);
  try{$data=$this->data($plan,$saved['data']['items']);}catch(InvalidArgumentException $e){return new JSONResponse(['error'=>$e->getMessage()],400);}
  return $this->plans->update($this->uid(),$id,$data,$revision)?new JSONResponse(['ok'=>true,'revision'=>$revision+1]):new JSONResponse(['error'=>'Revision conflict'],409);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function importSnapshot(array $document): JSONResponse {
  try{$data=PlanData::importSnapshot($document);}catch(InvalidArgumentException $e){return new JSONResponse(['error'=>$e->getMessage()],400);}
  return new JSONResponse(['id'=>$this->plans->create($this->uid(),$data)],201);
 }
 /** Validate a multi-day draft against the current author's exercise catalogue. */
 #[NoAdminRequired]
 public function validateTemplate(string $title,array $days): JSONResponse {
  try {
   $draft=\OCA\NextcloudPhysiotherapy\Service\ProgramTemplateDraft::normalize($title,$days);
   $owned=[];
   foreach($this->exercises->list($this->uid()) as $exercise) {
    if($exercise['editable']===true)$owned[(string)$exercise['id']]=true;
   }
   $checkedAtlas=false;
   foreach($draft['days'] as $day)foreach($day as $id) {
    if(!isset($owned[$id]) && !$checkedAtlas) {
     $checkedAtlas=true;
     foreach($this->atlas->owned($this->uid()) as $row)$owned[$row['id']]=true;
    }
    if(!isset($owned[$id]))return $this->missing();
   }
   return new JSONResponse($draft);
  }catch(InvalidArgumentException $e){return new JSONResponse(['error'=>'Invalid template'],400);}
 }
 #[NoAdminRequired]
 public function duplicate(string $id): JSONResponse {
  $saved=$this->plans->find($this->uid(),$id);if($saved===null)return $this->missing();
  return new JSONResponse(['id'=>$this->plans->create($this->uid(),$saved['data'])],201);
 }
 #[NoAdminRequired]
 public function delete(string $id): JSONResponse{return $this->plans->delete($this->uid(),$id)?new JSONResponse(['ok'=>true]):$this->missing();}
}