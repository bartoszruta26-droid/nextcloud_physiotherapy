<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\IRequest;
use OCP\IURLGenerator;
final class PageController extends Controller {
 public function __construct(IRequest $request,private IURLGenerator $urls) {parent::__construct('nextcloud_physiotherapy',$request);}
 #[NoAdminRequired]
 #[NoCSRFRequired]
 public function index(): TemplateResponse {
  return new TemplateResponse('nextcloud_physiotherapy','main',['api'=>$this->urls->linkToRoute('nextcloud_physiotherapy.exercise.index'),'plansApi'=>$this->urls->linkToRoute('nextcloud_physiotherapy.plan.index'),'grantsApi'=>$this->urls->linkToRoute('nextcloud_physiotherapy.planShare.create'),'publicPreviewApi'=>$this->urls->linkToRoute('nextcloud_physiotherapy.publicPlan.preview'),'publicFileApi'=>$this->urls->linkToRoute('nextcloud_physiotherapy.publicPlan.saveFile')]);
 }
}