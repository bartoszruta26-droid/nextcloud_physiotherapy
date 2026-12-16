<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

use InvalidArgumentException;
use OCP\IGroupManager;
use OCP\IUserSession;
use OCP\Share\IManager;

/** Authorization for a new direct grant to an ordinary or guest account. */
final class NativeAccountPlanPolicy {
 public function __construct(
  private IUserSession $session,
  private GuestAccessService $accounts,
  private IManager $sharing,
  private IGroupManager $groups
 ) {}
 public function authorize(string $recipient,int $days,int $now):string {
  $owner=$this->session->getUser();
  if($owner===null||!$owner->isEnabled()||!PlanShareData::validUid($owner->getUID()))throw new InvalidArgumentException('Sharing unavailable');
  $uid=$owner->getUID();
  PlanShareData::recipient($uid,$recipient);
  if(!$this->sharing->shareApiEnabled()||$this->sharing->sharingDisabledForUser($uid))throw new InvalidArgumentException('Sharing unavailable');
  $target=$this->accounts->resolve($recipient);
  if($target===null||!$this->sharing->currentUserCanEnumerateTargetUser($owner,$target))throw new InvalidArgumentException('Sharing unavailable');
  // Deliberately conservative: require a common group when the restriction is enabled.
  if($this->sharing->shareWithGroupMembersOnly()&&!array_intersect($this->groups->getUserGroupIds($owner),$this->groups->getUserGroupIds($target)))throw new InvalidArgumentException('Sharing unavailable');
  $limit=null;
  if($this->sharing->shareApiInternalDefaultExpireDateEnforced()){
   if(!$this->sharing->shareApiInternalDefaultExpireDate())throw new InvalidArgumentException('Sharing unavailable');
   $limit=$this->sharing->shareApiInternalDefaultExpireDays();
  }
  PlanShareData::internalExpires($days,$now,$limit);
  return $uid;
 }
}
