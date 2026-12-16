<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

use InvalidArgumentException;
use OCP\IUserSession;
use OCP\Share\IManager;

/** Owner-session policy for preparation only, not anonymous authorization. */
final class NativePublicPlanPolicy {
 public function __construct(
  private PublicPlanSettings $settings,
  private IManager $sharing,
  private IUserSession $session
 ) {}

 public function expiry(string $owner, bool $passwordPlanned, int $days, int $now): int {
  $user = $this->session->getUser();
  if ($owner === '' || $user === null || !$user->isEnabled() || $user->getUID() !== $owner) {
   throw new InvalidArgumentException('Public sharing unavailable');
  }
  if (!$this->settings->enabled() || !$this->sharing->shareApiEnabled()
   || $this->sharing->sharingDisabledForUser($owner) || !$this->sharing->shareApiAllowLinks()) {
   throw new InvalidArgumentException('Public sharing unavailable');
  }
  $serverMax = null;
  if ($this->sharing->shareApiLinkDefaultExpireDateEnforced()) {
   if (!$this->sharing->shareApiLinkDefaultExpireDate()) {
    throw new InvalidArgumentException('Public sharing unavailable');
   }
   $serverMax = $this->sharing->shareApiLinkDefaultExpireDays();
  }
  $maxDays = PublicPlanPolicy::effectiveMaxDays($this->settings->maxDays(), $serverMax);
  return PublicPlanPolicy::validate(true, true, $this->sharing->shareApiLinkEnforcePassword(),
   $passwordPlanned, $maxDays, $days, $now);
 }
}
