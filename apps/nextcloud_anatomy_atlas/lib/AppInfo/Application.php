<?php
declare(strict_types=1);
namespace OCA\NextcloudAnatomyAtlas\AppInfo;

use OCP\AppFramework\App;

class Application extends App {
 public const APP_ID = 'nextcloud_anatomy_atlas';
 public function __construct(array $urlParams = []) {
  parent::__construct(self::APP_ID, $urlParams);
 }
}
