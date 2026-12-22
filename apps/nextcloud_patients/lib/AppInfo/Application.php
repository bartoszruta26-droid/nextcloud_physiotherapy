<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\AppInfo;
use OCP\AppFramework\App;
final class Application extends App implements \OCP\AppFramework\Bootstrap\IBootstrap {
 public function register(\OCP\AppFramework\Bootstrap\IRegistrationContext $context): void {
  $context->registerMiddleware(\OCA\NextcloudPatients\Middleware\GuestAccess::class);
 }
 public function boot(\OCP\AppFramework\Bootstrap\IBootContext $context): void {}

 public function __construct(array $urlParams=[]){parent::__construct('nextcloud_patients',$urlParams);}
}