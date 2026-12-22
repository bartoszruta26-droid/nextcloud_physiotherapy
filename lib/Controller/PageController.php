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
 public function __construct(IRequest $request,private IURLGenerator $urls, private \OCP\App\IAppManager $apps, private \OCA\NextcloudPhysiotherapy\Middleware\GuestAccess $access) {parent::__construct('nextcloud_physiotherapy',$request);}
 /**
  * @NoAdminRequired
  * @NoCSRFRequired
  */
 #[NoAdminRequired]
 #[NoCSRFRequired]
 public function index(): TemplateResponse {
  $links = [];
  foreach (['nextcloud_exercise_atlas'=>'exercise', 'nextcloud_anatomy_atlas'=>'anatomy'] as $app=>$key) {
   if (!$this->apps->isEnabledForUser($app)) continue;
   try {
    $links[$key] = $this->urls->linkToRoute($app.'.page.index');
    if ($key === 'exercise') $links['api'] = $this->urls->linkToRoute($app.'.exercise.index');
   } catch (\OCP\AppFramework\QueryException | \Symfony\Component\Routing\Exception\RouteNotFoundException $e) {
    unset($links[$key]);
   }
  }
  if ($this->access->isGuest()) {
   $page = new TemplateResponse('nextcloud_physiotherapy','guest',[
    'atlasLinks'=>$links,
    'grantsApi'=>$this->urls->linkToRoute('nextcloud_physiotherapy.planShare.create'),
   ]);
   $page->addHeader('Cache-Control', 'no-store');
   return $page;
  }
  return new TemplateResponse('nextcloud_physiotherapy','main',['canInviteGuest'=>$this->apps->isEnabledForUser('guests'),'atlasLinks'=>$links,'api'=>$this->urls->linkToRoute('nextcloud_physiotherapy.exercise.index'),'plansApi'=>$this->urls->linkToRoute('nextcloud_physiotherapy.plan.index'),'grantsApi'=>$this->urls->linkToRoute('nextcloud_physiotherapy.planShare.create'),'publicPreviewApi'=>$this->urls->linkToRoute('nextcloud_physiotherapy.publicPlan.preview'),'planLinkApi'=>$this->urls->linkToRoute('nextcloud_physiotherapy.planLink.status'),'publicFileApi'=>$this->urls->linkToRoute('nextcloud_physiotherapy.publicPlan.saveFile')]);
 }
}
