<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use OCP\Constants;

final class PlanLinkSummary {
 public static function counts(array $links,string $uid,int $fileId,int $type,int $now):array {
   $counts=['protected'=>0,'unprotected'=>0,'extended'=>0,'noExpiry'=>0];
   foreach($links as $link){
    if($link->getNodeId()!==$fileId || $link->getSharedBy()!==$uid || $link->getShareType()!==$type)continue;
    $expiry=$link->getExpirationDate();
    if($expiry && $expiry->getTimestamp()<=$now)continue;
    if(!$expiry)$counts['noExpiry']++;
    if($link->getPermissions()!==Constants::PERMISSION_READ)$counts['extended']++;
    $password=$link->getPassword();
    $counts[is_string($password) && $password!=='' ? 'protected':'unprotected']++;
   }
   return $counts;
 }
}
