<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
final class PublicPlanExport {
 public function __construct(private PublicPlanPreview $preview){}
 public function prepare(string $owner,string $planId,int $revision):array {
  $data=$this->preview->prepare($owner,$planId,$revision);
  return ['format'=>'pdf','plan'=>$data['plan'],'revision'=>$data['revision'],'requiresReview'=>true,'rendered'=>false];
 }
}
