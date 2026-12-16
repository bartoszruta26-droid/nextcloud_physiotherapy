<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\IUser;
use OCP\IUserManager;

/** Shared eligibility for ordinary and Guests-managed authenticated accounts. */
final class GuestAccessService {
 public function __construct(private IUserManager $users){}
 public function resolve(string $uid):?IUser {
  if(!PlanShareData::validUid($uid))return null;
  $user=$this->users->get($uid);
  return $user!==null&&$user->isEnabled()&&$user->getUID()===$uid?$user:null;
 }
 public function eligibleAccount(string $uid):bool {
  return $this->resolve($uid)!==null;
 }
}
