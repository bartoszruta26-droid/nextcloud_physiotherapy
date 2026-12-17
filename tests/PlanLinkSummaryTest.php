<?php
declare(strict_types=1);
use OCA\NextcloudPhysiotherapy\Service\PlanLinkSummary;
use PHPUnit\Framework\TestCase;
require_once __DIR__.'/../lib/Service/PlanLinkSummary.php';

final class PlanLinkSummaryTest extends TestCase {
 public function testCountsOnlyActiveDirectLinksForOwner():void {
  $link=new class {
   public $owner='me',$id=42,$type=3,$expiry=null,$password=null,$permissions=1;
   public function getSharedBy(){return $this->owner;}
   public function getNodeId(){return $this->id;}
   public function getShareType(){return $this->type;}
   public function getExpirationDate(){return $this->expiry;}
   public function getPassword(){return $this->password;}
   public function getPermissions(){return $this->permissions;}
  };
  $links=[$link];
  foreach(['owner'=>'someone','type'=>0,'id'=>43,'expiry'=>new DateTimeImmutable('@100')] as $key=>$value){
   $other=clone $link;
   $other->$key=$value;
   $links[]=$other;
  }
  $protected=clone $link;
  $protected->expiry=new DateTimeImmutable('@101');
  $protected->password='private-hash';
  $protected->permissions=3;
  $links[]=$protected;
  self::assertSame(['protected'=>1,'unprotected'=>1,'extended'=>1,'noExpiry'=>1],PlanLinkSummary::counts($links,'me',42,3,100));
 }
}
