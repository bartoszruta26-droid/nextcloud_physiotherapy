<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\IConfig;
final class PublicPlanSettings {
 public function __construct(private IConfig $config){}
 public function enabled():bool {
  return $this->config->getAppValue('nextcloud_physiotherapy','public_plans_enabled','no')==='yes';
 }
 public function nativeFileLinksEnabled():bool {
  return $this->config->getAppValue('nextcloud_physiotherapy','native_file_links_enabled','no')==='yes';
 }
 public function maxDays():int {
  $value=$this->config->getAppValue('nextcloud_physiotherapy','public_plans_max_days','7');
  return preg_match('/^(?:[1-9]|[12][0-9]|30)$/D',$value)===1?(int)$value:0;
 }
}
