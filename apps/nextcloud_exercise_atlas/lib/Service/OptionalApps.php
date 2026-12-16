<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Service;
use OCP\App\IAppManager;
use OCP\IUserSession;
use OCP\INavigationManager;
final class OptionalApps {
 private const APPS=['files','viewer','guests','tables','cookbook','calendar','contacts','nextcloud_anatomy_atlas','nextcloud_exercise_atlas','nextcloud_physiotherapy','nextcloud_patients','nextcloud_dicomplus','photos','spreed','deck','tasks','notes','forms'];
 public function __construct(private IAppManager $apps,private IUserSession $session, private INavigationManager $navigation){}
 public function links(): array {
  $links=[];
  $available=$this->available();
  foreach ($this->navigation->getAll() as $entry) {
   $id=$entry['id'] ?? '';
   if ($id==='nextcloud_exercise_atlas' || empty($available[$id]) || empty($entry['href'])) continue;
   $links[$id]=$entry['href'];
  }
  return $links;
 }
 public function available(): array {
  $user=$this->session->getUser();
  if ($user===null) return [];
  $result=[];
  foreach(self::APPS as $id) $result[$id]=(bool)$this->apps->isEnabledForUser($id,$user);
  return $result;
 }
}
