<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Service;
use OCP\App\IAppManager;
use OCP\IUserSession;
final class OptionalApps {
 private const APPS=['files','viewer','guests','tables','cookbook','calendar','contacts','nextcloud_anatomy_atlas','nextcloud_exercise_atlas','nextcloud_physiotherapy'];
 public function __construct(private IAppManager $apps,private IUserSession $session){}
 public function available(): array {
  $user=$this->session->getUser();
  if ($user===null) return [];
  $result=[];
  foreach(self::APPS as $id) $result[$id]=(bool)$this->apps->isEnabledForUser($id,$user);
  return $result;
 }
}
