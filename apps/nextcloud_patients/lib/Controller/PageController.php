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
 public function __construct(IRequest $request,private Access $access,private IURLGenerator $urls){parent::__construct('nextcloud_patients',$request);}
 #[NoAdminRequired]
 #[NoCSRFRequired]
 public function index():TemplateResponse{
  $allowed=$this->access->uid()!==null;
  $r=new TemplateResponse('nextcloud_patients',$allowed?'main':'forbidden',$allowed?['api'=>$this->urls->linkToRoute('nextcloud_patients.patient.index')]:[]);
  $r->setStatus($allowed?200:403);$r->addHeader('Cache-Control','no-store');return $r;
 }
}