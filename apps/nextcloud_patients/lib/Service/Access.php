<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;
use OCP\IGroupManager;
use OCP\IUserSession;
final class Access {
 public function __construct(private IUserSession $session,private IGroupManager $groups){}
 public function uid(): ?string {
  $u=$this->session->getUser();
  return $u!==null&&$this->groups->isInGroup($u->getUID(),'physio-clinicians')?$u->getUID():null;
 }
}