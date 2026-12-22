<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

use OCP\Constants;
use OCP\IURLGenerator;
use OCP\Share\IManager;
use OCP\Share\IShare;

final class PatientLink {
 public function __construct(private PublicPlanFileExport $exports, private IManager $shares, private IURLGenerator $urls) {}

 public function create(string $uid, string $planId, int $revision, string $digest, bool $reviewed, string $password, int $days): array {
  if ($days < 1 || $days > 7 || mb_strlen(trim($password)) < 12 || strlen($password) > 256 || trim($password) !== $password) {
   throw new \InvalidArgumentException();
  }
  if (!$this->shares->shareApiEnabled() || !$this->shares->shareApiAllowLinks() || $this->shares->sharingDisabledForUser($uid)) {
   throw new \RuntimeException();
  }
  $expiry = new \DateTime("today +$days days");
  $limit = $expiry->getTimestamp();
  $copy = $this->exports->createReviewedFile($uid, $planId, $revision, $digest, $reviewed);
  $file = $copy['node'];
  if (!$file->isShareable() || $file->getOwner()?->getUID() !== $uid) {
   throw new \RuntimeException();
  }
  $share = $this->shares->newShare();
  $share->setNode($file);
  $share->setSharedBy($uid);
  $share->setShareType(IShare::TYPE_LINK);
  $share->setPermissions(Constants::PERMISSION_READ);
  $share->setPassword($password);
  $share->setExpirationDate($expiry);
  $created = $this->shares->createShare($share);
  try {
   $end = $created->getExpirationDate();
   if (!$end || $end->getTimestamp() > $limit || $end->getTimestamp() <= time()
       || !$created->getPassword() || !$created->getToken() || !$created->getId()
       || $created->getPermissions() !== Constants::PERMISSION_READ || $created->getShareType() !== IShare::TYPE_LINK) {
    throw new \RuntimeException();
   }
   $url = $this->urls->linkToRouteAbsolute('files_sharing.share.showShare', ['token'=>$created->getToken()]);
   if (parse_url($url, PHP_URL_SCHEME) !== 'https' || !parse_url($url, PHP_URL_HOST)) {
    throw new \RuntimeException();
   }
   return ['url'=>$url, 'expires'=>$end->format(DATE_ATOM), 'name'=>$copy['name'], 'fileId'=>$file->getId(), 'shareId'=>(string)$created->getId()];
  } catch (\Throwable $error) {
   $this->shares->deleteShare($created);
   throw $error;
  }
 }
}
