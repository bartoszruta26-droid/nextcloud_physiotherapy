<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;
use OCA\NextcloudPhysiotherapy\Service\PatientPlanStore;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;
use OCP\IUserSession;
final class PatientPlanController extends Controller {
 public function __construct(IRequest $request,private IUserSession $session,private PatientPlanStore $store){
  parent::__construct('nextcloud_physiotherapy',$request);
 }
 private function uid():?string {
  $u=$this->session->getUser();return $u!==null&&$u->isEnabled()?$u->getUID():null;
 }
 private function reply(array $data,int $status=200):JSONResponse {
  $r=new JSONResponse($data,$status);$r->addHeader('Cache-Control','private, no-store');return $r;
 }
 /** @NoAdminRequired */
 public function link(string $patientId,string $planId):JSONResponse {
  $uid=$this->uid();if($uid===null)return $this->reply([],403);
  try{$ok=$this->store->link($uid,$patientId,$planId);}
  catch(\Doctrine\DBAL\Exception\UniqueConstraintViolationException $e){return $this->reply(['error'=>'Plan already linked'],409);}
  return $ok?$this->reply(['planId'=>$planId],201):$this->reply([],404);
 }
 /** @NoAdminRequired */
 public function history(string $patientId):JSONResponse {
  $uid=$this->uid();if($uid===null)return $this->reply([],403);
  return $this->reply(['plans'=>$this->store->history($uid,$patientId)]);
 }
}
