<?php
declare(strict_types=1);
namespace OCA\NextcloudAnatomyAtlas\Controller;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\IRequest;
use OCP\IURLGenerator;
final class PageController extends Controller {
 public function __construct(IRequest $request, private IURLGenerator $urls) { parent::__construct('nextcloud_anatomy_atlas',$request); }
 #[NoAdminRequired]
 #[NoCSRFRequired]
 public function index(): TemplateResponse {
  return new TemplateResponse('nextcloud_anatomy_atlas','main',['diagram'=>$this->urls->imagePath('nextcloud_anatomy_atlas','body-regions.svg')]);
 }
}
