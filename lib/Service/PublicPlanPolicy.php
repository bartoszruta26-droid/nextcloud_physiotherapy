<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use InvalidArgumentException;
final class PublicPlanPolicy {
 public static function validate(bool $sharingAllowed,bool $linksAllowed,bool $passwordRequired,bool $hasPassword,int $maxDays,int $days,int $now):int {
  if(!$sharingAllowed||!$linksAllowed)throw new InvalidArgumentException('Public sharing disabled');
  if($passwordRequired&&!$hasPassword)throw new InvalidArgumentException('Password required');
  if($maxDays<1||$days>$maxDays)throw new InvalidArgumentException('Expiry exceeds policy');
  return PublicPlanData::expires($days,$now);
 }
}
