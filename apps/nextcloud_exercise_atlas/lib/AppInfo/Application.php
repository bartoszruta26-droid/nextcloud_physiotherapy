<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\AppInfo;

use OCP\AppFramework\App;

class Application extends App {
 public const APP_ID = 'nextcloud_exercise_atlas';
 public function __construct(array $urlParams = []) {
  parent::__construct(self::APP_ID, $urlParams);
 }
}
