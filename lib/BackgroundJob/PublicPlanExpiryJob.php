<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\BackgroundJob;
use OCA\NextcloudPhysiotherapy\Service\PublicPlanStore;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\BackgroundJob\TimedJob;
final class PublicPlanExpiryJob extends TimedJob {
 public function __construct(private ITimeFactory $clock,private PublicPlanStore $store){
  parent::__construct($clock);
  $this->setInterval(86400);
 }
 protected function run($argument):void {
  $this->store->purgeExpired($this->clock->getTime());
 }
}
