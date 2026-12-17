<?php
declare(strict_types=1);
use OCA\NextcloudPhysiotherapy\Service\PlanLinkSummary;

require_once __DIR__.'/../lib/Service/PlanLinkSummary.php';

// Isolated CLI test; do not load inside Nextcloud.
if (!class_exists(\OCP\Constants::class)) {
 class_alias(PlanLinkTestConstants::class, \OCP\Constants::class);
}
final class PlanLinkTestConstants { public const PERMISSION_READ=1; }
(function ():void {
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
  if (PlanLinkSummary::counts($links,'me',42,3,100)!==['protected'=>1,'unprotected'=>1,'extended'=>1,'noExpiry'=>1]) throw new RuntimeException('Unexpected link counts');
  if (PlanLinkSummary::counts([], 'me',42,3,100)!==['protected'=>0,'unprotected'=>0,'extended'=>0,'noExpiry'=>0]) throw new RuntimeException('Empty link counts');
  echo "Plan link summary OK\n";
})();
