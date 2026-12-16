<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use InvalidArgumentException;

/** Prepares a draft only; does not create a share or validate a password. */
final class PublicPlanPublisher {
 public function __construct(private PublicPlanPreview $preview, private NativePublicPlanPolicy $policy) {}
 public function prepare(string $owner,string $planId,int $revision,bool $reviewed,bool $passwordPlanned,int $days,int $now):array {
  if(!$reviewed)throw new InvalidArgumentException('Publication review required');
  $expiresAt=$this->policy->expiry($owner,$passwordPlanned,$days,$now);
  $snapshot=$this->preview->prepare($owner,$planId,$revision);
  return ['revision'=>$snapshot['revision'],'plan'=>$snapshot['plan'],'expiresAt'=>$expiresAt,'published'=>false];
 }
}
