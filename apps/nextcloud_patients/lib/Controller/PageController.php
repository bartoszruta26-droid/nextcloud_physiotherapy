<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Controller;
use OCA\NextcloudPatients\Service\Access;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\IRequest;
use OCP\IURLGenerator;
final class PageController extends Controller{
 public function __construct(IRequest $request,private Access $access,private IURLGenerator $urls,private \OCP\App\IAppManager $apps){parent::__construct('nextcloud_patients',$request);}
 /**
  * @NoAdminRequired
  * @NoCSRFRequired
  */
 #[NoAdminRequired]
 #[NoCSRFRequired]
 public function index():TemplateResponse{
  $role=$this->access->role();$allowed=$role!==null;
  $links = [];
  if ($allowed) {
   foreach (['nextcloud_physiotherapy'=>'physio','nextcloud_anatomy_atlas'=>'anatomy','nextcloud_exercise_atlas'=>'exercise'] as $app=>$key) {
    if (!$this->apps->isEnabledForUser($app)) continue;
    try {
     $links[$key] = $this->urls->linkToRoute($app.'.page.index');
     if ($key==='physio') $links['plans'] = $this->urls->linkToRoute($app.'.plan.recommendations');
     if ($key==='physio') $links['therapySessions'] = $this->urls->linkToRoute($app.'.patientTherapy.sessions',['id'=>'PATIENTID']);
     if ($key==='physio') $links['programs'] = $this->urls->linkToRoute($app.'.patientTherapy.history',['id'=>'PATIENTID']);
     if ($key==='anatomy') $links['mesh'] = $this->urls->linkToRoute($app.'.page.model',['id'=>'MODELID']);
     if ($key==='anatomy') $links['directory'] = $this->urls->linkToRoute($app.'.page.directory');
    } catch (\Symfony\Component\Routing\Exception\RouteNotFoundException $e) {
     // Older companion apps may not expose every route.
    }
   }
  }
  $r=new TemplateResponse('nextcloud_patients',$allowed?'main':'forbidden',$allowed?['role'=>$role,'links'=>$links,'api'=>$this->urls->linkToRoute('nextcloud_patients.patient.index')]:[]);
  $r->setStatus($allowed?200:403);$r->addHeader('Cache-Control','no-store');return $r;
 }
}
