<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Controller;
use InvalidArgumentException;
use OCA\NextcloudExerciseAtlas\Service\ExerciseData;
use OCA\NextcloudExerciseAtlas\Service\ExerciseStore;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\IRequest;
use OCP\IUserSession;
use OCP\IUserManager;
final class ExerciseController extends Controller {
 public function __construct(IRequest $request,private IUserSession $session,private IUserManager $users,private ExerciseStore $store) {parent::__construct('nextcloud_exercise_atlas',$request);}
 private function uid(): string {return $this->session->getUser()->getUID();}
 private function missing(): JSONResponse {return new JSONResponse(['error'=>'Not found'],404);}
 /**
  * @NoAdminRequired
  */
 #[NoAdminRequired]
 public function index(string $q='',string $category='',string $muscle='',string $difficulty='',string $equipment='',int $offset=0,int $limit=0,string $ordering=''): JSONResponse {
  $equipment=mb_substr(trim($equipment),0,100,'UTF-8');
  $muscle=mb_substr(trim($muscle),0,100,'UTF-8');
  return new JSONResponse(ExerciseData::page(ExerciseData::order(ExerciseData::filter($this->store->list($this->uid()),$q,$category,$muscle,$difficulty,$equipment),$ordering),$offset,$limit));
 }
 #[NoAdminRequired]
 public function create(array $exercise): JSONResponse {
  try {$data=ExerciseData::validate($exercise);} catch (InvalidArgumentException $e) {return new JSONResponse(['error'=>$e->getMessage()],400);}
  return new JSONResponse(['id'=>$this->store->create($this->uid(),$data)],201);
 }
 #[NoAdminRequired]
 public function update(string $id,array $exercise): JSONResponse {
  if (!$this->store->owns($id,$this->uid())) return $this->missing();
  try {$data=ExerciseData::validate($exercise);} catch (InvalidArgumentException $e) {return new JSONResponse(['error'=>$e->getMessage()],400);}
  return $this->store->update($id,$this->uid(),$data)?new JSONResponse(['ok'=>true]):$this->missing();
 }
 #[NoAdminRequired]
 public function delete(string $id): JSONResponse {return $this->store->delete($id,$this->uid())?new JSONResponse(['ok'=>true]):$this->missing();}
 #[NoAdminRequired]
 public function share(string $id,string $recipient): JSONResponse {
  if (!$this->store->owns($id,$this->uid())) return $this->missing();
  if ($recipient===$this->uid()||strlen($recipient)>64||!$this->users->userExists($recipient)) return new JSONResponse(['error'=>'Invalid recipient'],400);
  return $this->store->share($id,$this->uid(),$recipient)?new JSONResponse(['ok'=>true]):$this->missing();
 }
 #[NoAdminRequired]
 public function revoke(string $id,string $recipient): JSONResponse {return $this->store->revoke($id,$this->uid(),$recipient)?new JSONResponse(['ok'=>true]):$this->missing();}
}