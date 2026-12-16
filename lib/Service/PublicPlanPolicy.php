<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use InvalidArgumentException;
final class PublicPlanPolicy {
 public static function effectiveMaxDays(int $appMaxDays, ?int $enforcedServerMaxDays): int {
  if ($appMaxDays < 1 || $appMaxDays > 30) return 0;
  if ($enforcedServerMaxDays === null) return $appMaxDays;
  if ($enforcedServerMaxDays < 1) return 0;
  return min($appMaxDays, $enforcedServerMaxDays);
 }
 public static function validate(bool $sharingAllowed,bool $linksAllowed,bool $passwordRequired,bool $hasPassword,int $maxDays,int $days,int $now):int {
  if(!$sharingAllowed||!$linksAllowed)throw new InvalidArgumentException('Public sharing disabled');
  if($passwordRequired&&!$hasPassword)throw new InvalidArgumentException('Password required');
  if($maxDays<1||$maxDays>30||$days>$maxDays)throw new InvalidArgumentException('Expiry exceeds policy');
  return PublicPlanData::expires($days,$now);
 }
}
