<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\AppInfo;

use OCP\AppFramework\App;

class Application extends App implements \OCP\AppFramework\Bootstrap\IBootstrap {
 public function register(\OCP\AppFramework\Bootstrap\IRegistrationContext $context): void {
  $context->registerMiddleware(\OCA\NextcloudExerciseAtlas\Middleware\GuestAccess::class);
 }
 public function boot(\OCP\AppFramework\Bootstrap\IBootContext $context): void {}

 public const APP_ID = 'nextcloud_exercise_atlas';
 public function __construct(array $urlParams = []) {
  parent::__construct(self::APP_ID, $urlParams);
 }
}
