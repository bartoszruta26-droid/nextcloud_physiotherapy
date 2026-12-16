<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use InvalidArgumentException;
final class PublicPlanPreview {
 public function __construct(private PlanStore $plans){}
 public function prepare(string $owner,string $planId,int $revision):array {
  if(!PlanShareData::validUid($owner)||!PlanShareData::validId($planId)||$revision<1)throw new InvalidArgumentException('Invalid plan reference');
  $saved=$this->plans->find($owner,$planId);
  if($saved===null||$saved['revision']!==$revision)throw new InvalidArgumentException('Plan unavailable or changed');
  $plan=PublicPlanData::snapshot($saved['data']);
  $text=PublicPlanText::format($plan);
  return ['revision'=>$revision,'plan'=>$plan,'text'=>$text,'reviewDigest'=>hash('sha256',$text),'requiresReview'=>true];
 }
}
