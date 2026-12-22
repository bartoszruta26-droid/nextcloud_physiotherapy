<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\AppInfo;
use OCP\AppFramework\App;
final class Application extends App implements \OCP\AppFramework\Bootstrap\IBootstrap {
 public function register(\OCP\AppFramework\Bootstrap\IRegistrationContext $context):void{$context->registerMiddleware(\OCA\NextcloudPhysiotherapy\Middleware\GuestAccess::class);
  $context->registerNotifierService(\OCA\NextcloudPhysiotherapy\Notification\Notifier::class);}
 public function boot(\OCP\AppFramework\Bootstrap\IBootContext $context):void{}
 public const APP_ID = 'nextcloud_physiotherapy';
 public function __construct(array $urlParams = []) { parent::__construct(self::APP_ID, $urlParams); }
}