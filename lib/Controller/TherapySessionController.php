<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;
use OCA\NextcloudPhysiotherapy\Service\TherapySessionStore;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\IRequest;
use OCP\IUserSession;
use InvalidArgumentException;
final class TherapySessionController extends Controller {
 public function __construct(IRequest $request,private IUserSession $session,private TherapySessionStore $store){
  parent::__construct('nextcloud_physiotherapy',$request);
 }
 private function uid():?string{
  $user=$this->session->getUser();
  return $user!==null&&$user->isEnabled()?$user->getUID():null;
 }
 private function reply(array $data,int $status=200):JSONResponse{
  $r=new JSONResponse($data,$status);$r->addHeader('Cache-Control','private, no-store');return $r;
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function create(string $grantId,int $revision,array $outcome):JSONResponse{
  $uid=$this->uid();if($uid===null)return $this->reply([],403);
  try{$id=$this->store->record($uid,$grantId,$revision,$outcome);}
  catch(InvalidArgumentException $e){return $this->reply(['error'=>'Invalid session outcome'],400);}
  return $id===null?$this->reply(['error'=>'Grant unavailable or revision conflict'],409):$this->reply(['id'=>$id],201);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function history(string $grantId,int $from,int $until,int $offset=0):JSONResponse{
  $uid=$this->uid();if($uid===null)return $this->reply([],403);
  try{return $this->reply($this->store->history($uid,$grantId,$from,$until,$offset));}
  catch(InvalidArgumentException $e){return $this->reply(['error'=>'Invalid history filter'],400);}
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function report(string $grantId,int $from,int $until):JSONResponse{
  $uid=$this->uid();if($uid===null)return $this->reply([],403);
  try{return $this->reply($this->store->report($uid,$grantId,$from,$until));}
  catch(InvalidArgumentException $e){return $this->reply(['error'=>'Invalid report period or limit exceeded'],400);}
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function patientReport(string $patientId,int $from,int $until):JSONResponse{
  $uid=$this->uid();if($uid===null)return $this->reply([],403);
  try{$report=$this->store->patientReport($uid,$patientId,$from,$until);}
  catch(InvalidArgumentException $e){return $this->reply(['error'=>'Invalid report period or limit exceeded'],400);}
  return $report===null?$this->reply([],404):$this->reply($report);
 }
}
