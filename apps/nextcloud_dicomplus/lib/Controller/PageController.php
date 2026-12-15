<?php
declare(strict_types=1);
namespace OCA\NextcloudDicomplus\Controller;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\IRequest;
use OCP\IUserSession;
use OCP\IGroupManager;
final class PageController extends Controller{
 public function __construct(IRequest $request,private IUserSession $session,private IGroupManager $groups){parent::__construct('nextcloud_dicomplus',$request);}
 #[NoAdminRequired]
 #[NoCSRFRequired]
 public function index():TemplateResponse{
  $u=$this->session->getUser();$allowed=$u!==null&&$this->groups->isInGroup($u->getUID(),'physio-imaging');
  $r=new TemplateResponse('nextcloud_dicomplus',$allowed?'main':'forbidden');
  $r->setStatus($allowed?200:403);$r->addHeader('Cache-Control','no-store');return $r;
 }
}