<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

use OCP\Constants;
use OCP\Files\IRootFolder;
use OCP\IURLGenerator;
use OCP\Share\IManager;
use OCP\Share\IShare;

final class GuestWelcome {
 public function __construct(private IRootFolder $root, private IManager $shares, private IURLGenerator $urls) {}

 /** Called only after an authorized account grant. No patient or grant identifiers in the file. */
 public function send(string $owner, string $recipient, int $days): void {
  $url = $this->urls->linkToRouteAbsolute('nextcloud_physiotherapy.page.index');
  if (parse_url($url, PHP_URL_SCHEME) !== 'https') throw new \RuntimeException();
  $folder = $this->root->getUserFolder($owner);
  $file = $folder->newFile('portal-'.bin2hex(random_bytes(12)).'.txt',
   "Po zalogowaniu otwórz stronę i wybierz Otrzymane konspekty.\n".$url."\n");
  $share = $this->shares->newShare();
  $share->setNode($file);
  $share->setSharedBy($owner);
  $share->setSharedWith($recipient);
  $share->setShareType(IShare::TYPE_USER);
  $share->setPermissions(Constants::PERMISSION_READ);
  $share->setExpirationDate(new \DateTime("today +$days days"));
  $this->shares->createShare($share);
 }
}
