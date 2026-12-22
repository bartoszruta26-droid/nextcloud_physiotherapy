<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Controller;
use OCA\NextcloudPatients\Service\Access;
use OCA\NextcloudPatients\Service\LaboratoryStore;
use OCA\NextcloudPatients\Service\LaboratoryData;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\IRequest;
final class LaboratoryController extends Controller {
 public function __construct(IRequest $request,private Access $access,private LaboratoryStore $store){parent::__construct('nextcloud_patients',$request);}
 private function reply(array $data,int $status=200):JSONResponse {
  $r=new JSONResponse($data,$status);$r->addHeader('Cache-Control','private, no-store');return $r;
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function append(string $id,int $revision,array $observation):JSONResponse {
  if (!$this->access->uid(Access::APPEND)) return $this->reply(['error'=>'Forbidden'],403);
  if (!preg_match('/^[a-f0-9]{32}$/D',$id)||$revision<1||$revision>=2147483647) return $this->reply(['error'=>'Invalid parameters'],400);
  try {$result=$this->store->append($id,$revision,$observation);}
  catch (\InvalidArgumentException $e){return $this->reply(['error'=>'Invalid observation'],400);}
  return $result===null?$this->reply(['error'=>'Record unavailable or revision conflict'],409):$this->reply(['id'=>$result,'revision'=>$revision+1],201);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function import(string $id,int $revision,array $observations):JSONResponse {
  if (!$this->access->uid(Access::APPEND)) return $this->reply(['error'=>'Forbidden'],403);
  if (!preg_match('/^[a-f0-9]{32}$/D',$id)||$revision<1||$revision>=2147483647) return $this->reply(['error'=>'Invalid parameters'],400);
  try {$ids=$this->store->appendBatch($id,$revision,$observations);}
  catch (\OCA\NextcloudPatients\Service\DuplicateObservations $e) {
   return $this->reply(['error'=>'duplicate_observations','positions'=>$e->positions],409);
  }
  catch (\InvalidArgumentException $e){return $this->reply(['error'=>'Invalid batch'],400);}
  return $ids===null?$this->reply(['error'=>'Record unavailable or revision conflict'],409):$this->reply(['ids'=>$ids,'revision'=>$revision+1],201);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function importFhir(string $id,int $revision,array $bundle):JSONResponse {
  if (!$this->access->uid(Access::APPEND)) return $this->reply(['error'=>'Forbidden'],403);
  try {$rows=\OCA\NextcloudPatients\Service\LaboratoryFhirImport::parse($bundle,$id);}
  catch (\InvalidArgumentException|\TypeError $e){return $this->reply(['error'=>'Unsupported FHIR bundle'],400);}
  return $this->import($id,$revision,$rows);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function index(string $id,int $offset=0):JSONResponse {
  if (!$this->access->uid(Access::READ)) return $this->reply(['error'=>'Forbidden'],403);
  if (!preg_match('/^[a-f0-9]{32}$/D',$id)||$offset<0||$offset>100000) return $this->reply(['error'=>'Invalid parameters'],400);
  $page=$this->store->history($id,$offset);
  return $page===null?$this->reply(['error'=>'Not found'],404):$this->reply($page);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function fhir(string $id,int $offset=0):JSONResponse {
  if (!$this->access->uid(Access::READ)) return $this->reply(['error'=>'Forbidden'],403);
  if (!preg_match('/^[a-f0-9]{32}$/D',$id)||$offset<0||$offset>100000) return $this->reply(['error'=>'Invalid parameters'],400);
  $page=$this->store->history($id,$offset);
  if ($page===null) return $this->reply(['error'=>'Not found'],404);
  $entries=[];
  foreach ($page['items'] as $row) $entries[]=['resource'=>LaboratoryData::observation($row,$id,$row['id'])];
  $response=$this->reply(['resourceType'=>'Bundle','type'=>'collection','entry'=>$entries]);
  if ($page['hasMore']) $response->addHeader('X-Next-Offset',(string)($offset+50));
  return $response;
 }
}
