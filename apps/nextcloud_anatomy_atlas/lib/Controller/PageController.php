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
 /**
  * @NoAdminRequired
  * @NoCSRFRequired
  */
 #[NoAdminRequired]
 #[NoCSRFRequired]
 public function model(string $id): \OCP\AppFramework\Http\Response {
  $model = ModelLibrary::models()[$id] ?? null;
  if (!$model || !is_readable(ModelLibrary::ROOT . $model['file'])) {
   return new \OCP\AppFramework\Http\JSONResponse([], 404);
  }
  return new \OCP\AppFramework\Http\DataDownloadResponse(
   file_get_contents(ModelLibrary::ROOT . $model['file']), basename($model['file']), 'application/octet-stream'
  );
 }
 /**
  * @NoAdminRequired
  * @NoCSRFRequired
  */
 #[NoAdminRequired]
 #[NoCSRFRequired]
 public function index(string $q = '', string $group = '', string $sex = 'male', string $view = 'front'): TemplateResponse {
  return new TemplateResponse('nextcloud_anatomy_atlas','main',['models'=>ModelLibrary::models(),'modelUrl'=>$this->urls->linkToRoute('nextcloud_anatomy_atlas.page.model',['id'=>'MODELID']),'query'=>mb_substr(trim($q),0,160,'UTF-8'),'group'=>$group,'groupNames'=>array_keys(AnatomyCatalogue::groups()),'groups'=>AnatomyCatalogue::filter($q,$group),'optionalApps'=>$this->optionalApps->links(),'muscleSelection'=>MuscleDiagram::selection($sex,$view),'musclePaths'=>MuscleDiagram::paths($sex,$view),'muscleDiagrams'=>array_map(fn(string $file): string => $this->urls->imagePath('nextcloud_anatomy_atlas',$file),['male-front.svg','male-back.svg','female-front.svg','female-back.svg']),'diagram'=>$this->urls->imagePath('nextcloud_anatomy_atlas','body-regions.svg')]);
 }
}
