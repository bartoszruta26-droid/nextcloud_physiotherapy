<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

use OCP\Constants;
use OCP\IURLGenerator;
use OCP\Share\IManager;
use OCP\Share\IShare;

final class PatientLink {
 public function __construct(private PublicPlanFileExport $exports, private IManager $shares, private IURLGenerator $urls, private \OCP\Files\IRootFolder $root) {}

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
   $url = $this->urls->linkToRouteAbsolute('files_sharing.sharecontroller.showShare', ['token'=>$created->getToken()]);
   if (parse_url($url, PHP_URL_SCHEME) !== 'https' || !parse_url($url, PHP_URL_HOST)) {
    throw new \RuntimeException();
   }
   return ['url'=>$url, 'expires'=>$end->format(DATE_ATOM), 'name'=>$copy['name'], 'fileId'=>$file->getId(), 'shareId'=>(string)$created->getId()];
  } catch (\Throwable $error) {
   $this->shares->deleteShare($created);
   throw $error;
  }
 }

 public function revoke(string $uid, string $name, int $fileId, string $shareId): bool {
  if ($fileId <= 0 || !preg_match('/^konspekt-cwiczen-[a-f0-9]{16}\.txt$/D', $name) || !ctype_digit($shareId)) {
   return false;
  }
  $file = $this->root->getUserFolder($uid)->get($name);
  if (!$file instanceof \OCP\Files\File || $file->getId() !== $fileId || $file->getOwner()?->getUID() !== $uid) {
   return false;
  }
  foreach ($this->shares->getSharesBy($uid, IShare::TYPE_LINK, $file, false, 100) as $link) {
   if ((string)$link->getId() === $shareId && $link->getSharedBy() === $uid
       && $link->getShareType() === IShare::TYPE_LINK && (int)$link->getNodeId() === $fileId) {
    $this->shares->deleteShare($link);
    return true;
   }
  }
  return false;
 }
}
