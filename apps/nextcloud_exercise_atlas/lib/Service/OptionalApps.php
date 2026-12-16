<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Service;
use OCP\App\IAppManager;
use OCP\IUserSession;
use OCP\IURLGenerator;
final class OptionalApps {
 private const APPS=['files','viewer','guests','tables','cookbook','calendar','contacts','nextcloud_anatomy_atlas','nextcloud_exercise_atlas','nextcloud_physiotherapy'];
 public function __construct(private IAppManager $apps,private IUserSession $session, private IURLGenerator $urls){}
 public function links(): array {
  $links=[];
  foreach ($this->available() as $id=>$enabled) {
   if (!$enabled || $id==='nextcloud_exercise_atlas') continue;
   $links[$id]=$this->urls->linkTo('', 'index.php/apps/'.$id.'/');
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
