<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Controller;

use OCA\NextcloudPatients\Service\Access;
use OCA\NextcloudPatients\Service\ConsultationStore;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;

final class ConsultationController extends Controller {
 public function __construct(IRequest $request,private Access $access,private ConsultationStore $store){
  parent::__construct('nextcloud_patients',$request);
 }
 private function reply(?array $data,int $status=200):JSONResponse {
  $r=new JSONResponse($data??[],$data===null?404:$status);
  $r->addHeader('Cache-Control','private, no-store');
  return $r;
 }
 private function valid(string $id):bool{return preg_match('/^[a-f0-9]{32}$/D',$id)===1;}
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function grant(string $id,string $entry,string $recipient,int $revision,int $days,int $allowReply=0):JSONResponse {
  $uid=$this->access->uid(Access::MANAGE);
  if(!$uid)return $this->reply([],403);
  return $this->reply($this->valid($id)?$this->store->grant($uid,$id,$entry,$recipient,$revision,$days,$allowReply===1):null,201);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function answer(string $id,string $body):JSONResponse {
  $uid=$this->access->uid(Access::APPEND);
  if(!$uid)return $this->reply([],403);
  $body=trim($body);
  if(!$this->valid($id)||!mb_check_encoding($body,'UTF-8')||mb_strlen($body)>4000||
   !preg_match('/[^\\s\\p{Z}]/u',$body)||str_contains($body,"\0"))return $this->reply([],400);
  if(!$this->store->answer($uid,$id,$body))return $this->reply([],409);
  return $this->reply(['ok'=>true],201);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function incoming(int $offset=0):JSONResponse {
  $uid=$this->access->uid();
  if(!$uid)return $this->reply([],403);
  if($offset<0||$offset>100000)return $this->reply([],400);
  return $this->reply($this->store->incoming($uid,$offset));
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function read(string $id):JSONResponse {
  $uid=$this->access->uid();
  if(!$uid)return $this->reply([],403);
  $entry=$this->valid($id)?$this->store->read($uid,$id):null;
  if($entry!==null&&$this->access->uid(Access::APPEND)&&$this->store->canAnswer($uid,$id))$entry['canAnswer']=true;
  return $this->reply($entry);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function revoke(string $id):JSONResponse {
  $uid=$this->access->uid(Access::MANAGE);
  if(!$uid)return $this->reply([],403);
  return $this->reply($this->valid($id)&&$this->store->revoke($uid,$id)?['ok'=>true]:null);
 }
 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function history(string $id,int $offset=0):JSONResponse {
  $uid=$this->access->uid(Access::MANAGE);
  if(!$uid)return $this->reply([],403);
  if(!$this->valid($id)||$offset<0||$offset>100000)return $this->reply([],400);
  return $this->reply($this->store->history($uid,$id,$offset));
 }
}
