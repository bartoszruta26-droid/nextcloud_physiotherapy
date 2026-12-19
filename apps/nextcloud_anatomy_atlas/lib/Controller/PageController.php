<?php
declare(strict_types=1);
namespace OCA\NextcloudAnatomyAtlas\Controller;
use OCA\NextcloudAnatomyAtlas\Service\ModelLibrary;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\IRequest;
use OCP\IURLGenerator;
use OCA\NextcloudAnatomyAtlas\Service\OptionalApps;
use OCA\NextcloudAnatomyAtlas\Service\AnatomyCatalogue;
use OCA\NextcloudAnatomyAtlas\Service\MuscleDiagram;
final class PageController extends Controller {
 public function __construct(IRequest $request, private IURLGenerator $urls, private OptionalApps $optionalApps) { parent::__construct('nextcloud_anatomy_atlas',$request); }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function directory(): \OCP\AppFramework\Http\JSONResponse {
  return new \OCP\AppFramework\Http\JSONResponse(['models'=>ModelLibrary::directory()]);
 }
 /**
  * @NoAdminRequired
  * @NoCSRFRequired
  */
 #[NoAdminRequired]
 #[NoCSRFRequired]
 public function model(string $id): \OCP\AppFramework\Http\Response {
  $model = ModelLibrary::models()[$id] ?? null;
  if (!$model) {
   return new \OCP\AppFramework\Http\JSONResponse([], 404);
  }
  $data = ModelLibrary::read($model);
  if ($data === null) {
   return new \OCP\AppFramework\Http\JSONResponse([], 503);
  }
  $filename = isset($model['offset']) ? $id . '.obj' : basename($model['file']);
  return new \OCP\AppFramework\Http\DataDownloadResponse(
   $data, $filename, 'application/octet-stream'
  );
 }
 /**
  * @NoAdminRequired
  * @NoCSRFRequired
  */
 #[NoAdminRequired]
 #[NoCSRFRequired]
 public function index(string $q = '', string $group = '', string $sex = 'male', string $view = 'front'): TemplateResponse {
  return new TemplateResponse('nextcloud_anatomy_atlas','main',['lodWorker'=>$this->urls->linkTo('nextcloud_anatomy_atlas','js/lod-worker.js'),'models'=>ModelLibrary::models(),'viewerUrl'=>$this->urls->linkTo('nextcloud_anatomy_atlas','third_party/open-anatomy-atlas/src/renderer/index.html'),'modelUrl'=>$this->urls->linkToRoute('nextcloud_anatomy_atlas.page.model',['id'=>'MODELID']),'query'=>mb_substr(trim($q),0,160,'UTF-8'),'group'=>$group,'groupNames'=>array_keys(AnatomyCatalogue::groups()),'groups'=>AnatomyCatalogue::filter($q,$group),'optionalApps'=>$this->optionalApps->links(),'muscleSelection'=>MuscleDiagram::selection($sex,$view),'musclePaths'=>MuscleDiagram::paths($sex,$view),'muscleDiagrams'=>array_map(fn(string $file): string => $this->urls->imagePath('nextcloud_anatomy_atlas',$file),['male-front.svg','male-back.svg','female-front.svg','female-back.svg']),'diagram'=>$this->urls->imagePath('nextcloud_anatomy_atlas','body-regions.svg')]);
 }
}
