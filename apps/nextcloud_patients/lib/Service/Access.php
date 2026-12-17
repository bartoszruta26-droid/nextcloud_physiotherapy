<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;

use OCP\IGroupManager;
use OCP\IUserSession;

final class Access {
 public const READ='read', APPEND='append', MANAGE='manage';
 public function __construct(private IUserSession $session,private IGroupManager $groups){}

 private function identity(): ?array {
  $user=$this->session->getUser();
  if(!$user || !$user->isEnabled())return null;
  $uid=$user->getUID();
  if($uid==='' || !$this->groups->isInGroup($uid,'physio-clinicians'))return null;
  if($this->groups->isInGroup($uid,'physio-patients-readonly'))return [$uid,self::READ];
  if($this->groups->isInGroup($uid,'physio-patients-documentation'))return [$uid,self::APPEND];
  return [$uid,self::MANAGE];
 }

 public function role(): ?string {
  return $this->identity()[1]??null;
 }

 public function uid(string $action=self::READ): ?string {
  $identity=$this->identity();
  if(!$identity)return null;
  [$uid,$role]=$identity;
  $allowed=match($action){
   self::READ=>true,
   self::APPEND=>in_array($role,[self::APPEND,self::MANAGE],true),
   self::MANAGE=>$role===self::MANAGE,
   default=>false,
  };
  return $allowed?$uid:null;
 }
}
