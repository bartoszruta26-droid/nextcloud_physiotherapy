<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use InvalidArgumentException;
final class PublicPlanPublisher {
 public function __construct(private PublicPlanPreview $preview){}
 public function prepare(string $owner,string $planId,int $revision,bool $reviewed,bool $sharingAllowed,bool $linksAllowed,bool $passwordRequired,bool $hasPassword,int $maxDays,int $days,int $now):array {
  if(!$reviewed)throw new InvalidArgumentException('Publication review required');
  $expiresAt=PublicPlanPolicy::validate($sharingAllowed,$linksAllowed,$passwordRequired,$hasPassword,$maxDays,$days,$now);
  $snapshot=$this->preview->prepare($owner,$planId,$revision);
  return ['revision'=>$snapshot['revision'],'plan'=>$snapshot['plan'],'expiresAt'=>$expiresAt,'published'=>false];
 }
}
