<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Controller;
use InvalidArgumentException;
use OCA\NextcloudPatients\Service\Access;
use OCA\NextcloudPatients\Service\PatientData;
use OCA\NextcloudPatients\Service\MedicalEntryData;
use OCA\NextcloudPatients\Service\PatientStore;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\IRequest;
final class PatientController extends Controller{
 public function __construct(IRequest $request,private Access $access,private PatientStore $store,private \OCP\App\IAppManager $apps,private \OCP\IDBConnection $db){parent::__construct('nextcloud_patients',$request);}
 private function reply(array $data,int $status=200):JSONResponse{$r=new JSONResponse($data,$status);$r->addHeader('Cache-Control','no-store');return $r;}
 #[NoAdminRequired]
 public function byProgram(string $id):JSONResponse{
  $uid=$this->access->uid();
  if($uid===null)return $this->reply([],403);
  if(!preg_match('/^[a-f0-9]{32}$/D',$id)||!$this->apps->isEnabledForUser('nextcloud_physiotherapy'))return $this->reply([],404);
  if(!method_exists(\OCA\NextcloudPhysiotherapy\Service\PlanStore::class,'chartPrograms'))return $this->reply([],404);
  $record=$this->store->byProgram($uid,$id);
  return $record===null?$this->reply([],404):$this->reply($record);
 }
 #[NoAdminRequired]
 public function index(int $offset=0):JSONResponse{
  if(($uid=$this->access->uid())===null)return $this->reply(['error'=>'Forbidden'],403);
  if($offset<0||$offset>100000)return $this->reply(['error'=>'Invalid offset'],400);
  return $this->reply($this->store->list($uid,$offset));
 }
 #[NoAdminRequired]
 public function create(array $patient):JSONResponse{
  if(($uid=$this->access->uid(Access::MANAGE))===null)return $this->reply(['error'=>'Forbidden'],403);
  try{$data=PatientData::validate($patient);}catch(InvalidArgumentException $e){return $this->reply(['error'=>$e->getMessage()],400);}
  return $this->reply(['id'=>$this->store->create($uid,$data)],201);
 }
 #[NoAdminRequired]
 public function update(string $id,int $revision,array $patient):JSONResponse{
  if(($uid=$this->access->uid(Access::MANAGE))===null)return $this->reply(['error'=>'Forbidden'],403);
  if(!preg_match('/^[a-f0-9]{32}$/D',$id)||$revision<1||$revision>=2147483647)return $this->reply(['error'=>'Invalid revision or ID'],400);
  try{$data=PatientData::validate($patient);}catch(InvalidArgumentException $e){return $this->reply(['error'=>$e->getMessage()],400);}
  return $this->store->change($uid,$id,$revision,$data,false)?$this->reply(['ok'=>true]):$this->reply(['error'=>'Record unavailable or revision conflict'],409);
 }
 #[NoAdminRequired]
 public function archive(string $id,int $revision):JSONResponse{
  if(($uid=$this->access->uid(Access::MANAGE))===null)return $this->reply(['error'=>'Forbidden'],403);
  if(!preg_match('/^[a-f0-9]{32}$/D',$id)||$revision<1||$revision>=2147483647)return $this->reply(['error'=>'Invalid revision or ID'],400);
  return $this->store->change($uid,$id,$revision,null,true)?$this->reply(['ok'=>true]):$this->reply(['error'=>'Record unavailable or revision conflict'],409);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function restore(string $id,int $revision):JSONResponse{
  if(($uid=$this->access->uid(Access::MANAGE))===null)return $this->reply(['error'=>'Forbidden'],403);
  if(!preg_match('/^[a-f0-9]{32}$/D',$id)||$revision<1||$revision>=2147483647)return $this->reply(['error'=>'Invalid revision or ID'],400);
  return $this->store->restore($uid,$id,$revision)?$this->reply(['ok'=>true]):$this->reply(['error'=>'Record unavailable or revision conflict'],409);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function auditHistory(string $id,int $offset=0):JSONResponse{
  if(($uid=$this->access->uid())===null)return $this->reply(['error'=>'Forbidden'],403);
  if(!preg_match('/^[a-f0-9]{32}$/D',$id)||$offset<0||$offset>100000)return $this->reply(['error'=>'Invalid parameters'],400);
  $data=$this->store->auditHistory($uid,$id,$offset);
  return $data===null?$this->reply(['error'=>'Not found'],404):$this->reply($data);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function medicalIndex(string $id,int $offset=0):JSONResponse {
  if(($uid=$this->access->uid())===null)return $this->reply(['error'=>'Forbidden'],403);
  if(!preg_match('/^[a-f0-9]{32}$/D',$id)||$offset<0||$offset>100000)return $this->reply(['error'=>'Invalid parameters'],400);
  $rows=$this->store->entries($uid,$id,$offset);
  if($rows===null && (new \OCA\NextcloudPatients\Service\TeamAccess($this->db,$this->access))->allows($id,'medical',Access::READ)){
   $rows=$this->store->sharedEntries($uid,$id,$offset);
  }
  return $rows===null?$this->reply(['error'=>'Not found'],404):$this->reply($rows);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function programHistory(string $id):JSONResponse {
  if(($uid=$this->access->uid())===null)return $this->reply(['error'=>'Forbidden'],403);
  if(!preg_match('/^[a-f0-9]{32}$/D',$id))return $this->reply(['error'=>'Invalid ID'],400);
  $history=$this->store->programHistory($uid,$id);
  return $history===null?$this->reply(['error'=>'Not found'],404):$this->reply($history);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function sourceEntry(string $id,string $entryId):JSONResponse {
  if(($uid=$this->access->uid())===null)return $this->reply([],403);
  foreach([$id,$entryId] as $key)if(!preg_match('/^[a-f0-9]{32}$/D',$key))return $this->reply([],400);
  $data=$this->store->sourceEntry($uid,$id,$entryId);
  return $data===null?$this->reply([],404):$this->reply($data);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function neurologicalHistory(string $id):JSONResponse {
  if(($uid=$this->access->uid())===null)return $this->reply(['error'=>'Forbidden'],403);
  if(!preg_match('/^[a-f0-9]{32}$/D',$id))return $this->reply([],400);
  $data=$this->store->neurologicalHistory($uid,$id);
  return $data===null?$this->reply([],404):$this->reply($data);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function measurementHistory(string $id,int $bodyMap=0):JSONResponse {
  if(($uid=$this->access->uid())===null)return $this->reply(['error'=>'Forbidden'],403);
  if(!preg_match('/^[a-f0-9]{32}$/D',$id))return $this->reply(['error'=>'Invalid ID'],400);
  $data=$this->store->measurementHistory($uid,$id,$bodyMap===1);
  return $data===null?$this->reply(['error'=>'Not found'],404):$this->reply($data);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function medicalAppend(string $id,int $revision,array $entry):JSONResponse {
  if(($uid=$this->access->uid(Access::APPEND))===null)return $this->reply(['error'=>'Forbidden'],403);
  if(!preg_match('/^[a-f0-9]{32}$/D',$id)||$revision<1||$revision>=2147483647)return $this->reply(['error'=>'Invalid revision or ID'],400);
  try{$data=MedicalEntryData::validate($entry);
   if(isset($entry['sourcePlans'])){
    $refs=$entry['sourcePlans'];
    if($data['kind']!=='recommendation'||empty($data['details']['homeExercises'])||!is_array($refs)||!array_is_list($refs)||count($refs)>10||!$this->apps->isEnabledForUser('nextcloud_physiotherapy')||!class_exists(\OCA\NextcloudPhysiotherapy\Service\PlanStore::class))throw new InvalidArgumentException();
    $plans=new \OCA\NextcloudPhysiotherapy\Service\PlanStore($this->db);
    foreach($refs as $ref){
     if(!is_string($ref)||!preg_match('/^([a-f0-9]{32}):([1-9][0-9]{0,9})$/D',$ref,$parts))throw new InvalidArgumentException();
     $plan=$plans->find($uid,$parts[1]);
     if(!$plan||$plan['revision']!==(int)$parts[2])return $this->reply(['error'=>'Plan unavailable or changed'],409);
     $data['sourceTitles'][$ref]=$plan['title'];
    }
    $data['sourcePlans']=array_values(array_unique($refs));
   }
   $r=$this->store->appendEntry($uid,$id,$revision,$data);}catch(InvalidArgumentException $e){return $this->reply(['error'=>'Invalid entry'],400);}
  return $r===null?$this->reply(['error'=>'Record unavailable or revision conflict'],409):$this->reply($r,201);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function recordSession(string $id,string $sessionId,int $revision):JSONResponse {
  if(($uid=$this->access->uid(Access::APPEND))===null)return $this->reply([],403);
  if(!$this->apps->isEnabledForUser('nextcloud_physiotherapy')||
   !class_exists(\OCA\NextcloudPhysiotherapy\Service\TherapySessionData::class))return $this->reply([],503);
  foreach([$id,$sessionId] as $key)if(!preg_match('/^[a-f0-9]{32}$/D',$key))return $this->reply([],400);
  if($revision<1||$revision>=2147483647)return $this->reply([],400);
  try{
   $saved=$this->store->appendEntry($uid,$id,$revision,[],null,$sessionId);
   return $saved===null?$this->reply([],409):$this->reply($saved,201);
  }catch(\DomainException|InvalidArgumentException|\JsonException $e){
   return $this->reply([],409);
  }
 }
}
