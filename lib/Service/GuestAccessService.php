<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\IUserManager;
final class GuestAccessService {
 public function __construct(private IUserManager $users){}
 public function eligibleAccount(string $uid):bool {
  if($uid===''||strlen($uid)>64||preg_match('/[\x00-\x1f\x7f]/',$uid))return false;
  $user=$this->users->get($uid);
  return $user!==null&&$user->isEnabled();
 }
}
