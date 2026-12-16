<?php
declare(strict_types=1);
// Included by NativePublicPlanPolicyTest.php after its isolated fixture interfaces.
require_once __DIR__.'/../lib/Service/GuestAccessService.php';
require_once __DIR__.'/../lib/Service/NativeAccountPlanPolicy.php';

use OCA\NextcloudPhysiotherapy\Service\GuestAccessService;
use OCA\NextcloudPhysiotherapy\Service\NativeAccountPlanPolicy;
use OCA\NextcloudPhysiotherapy\Service\PlanShareData;

final class FixtureAccountDirectory implements \OCP\IUserManager {
 public ?\OCP\IUser $target;
 public function __construct(){$this->target=new FixtureUser(true,'fixture-guest');}
 public function get(string $uid):?\OCP\IUser{return $uid==='fixture-guest'?$this->target:null;}
}
final class FixtureGroupDirectory implements \OCP\IGroupManager {
 public array $ownerGroups=['therapy'],$recipientGroups=['therapy'];
 public function getUserGroupIds(\OCP\IUser $user):array {
  return $user->getUID()==='fixture-owner'?$this->ownerGroups:$this->recipientGroups;
 }
}
function accountFixture():array {
 $session=new FixtureSession();$directory=new FixtureAccountDirectory();
 $sharing=new FixtureSharing();$groups=new FixtureGroupDirectory();$accounts=new GuestAccessService($directory);
 return [new NativeAccountPlanPolicy($session,$accounts,$sharing,$groups),$session,$directory,$sharing,$groups,$accounts];
}
[$policy,$session,$directory,$sharing,$groups,$accounts]=accountFixture();
if($policy->authorize('fixture-guest',3,100)!=='fixture-owner')throw new RuntimeException('Valid direct grant denied');
if(!$accounts->eligibleAccount('fixture-guest')||$accounts->eligibleAccount('unknown'))throw new RuntimeException('Invalid native account eligibility');
foreach([
 static function($u,$d,$s,$g){$u->user=null;},
 static function($u,$d,$s,$g){$u->user->enabled=false;},
 static function($u,$d,$s,$g){$d->target=null;},
 static function($u,$d,$s,$g){$d->target->enabled=false;},
 static function($u,$d,$s,$g){$d->target->uid='different-uid';},
 static function($u,$d,$s,$g){$s->enabled=false;},
 static function($u,$d,$s,$g){$s->excluded=true;},
 static function($u,$d,$s,$g){$s->enumerate=false;},
 static function($u,$d,$s,$g){$s->groupsOnly=true;$g->recipientGroups=['external'];},
 static function($u,$d,$s,$g){$s->internalExpiry=false;},
 static function($u,$d,$s,$g){$s->internalDays=0;}
] as $mutate){
 [$policy,$session,$directory,$sharing,$groups]=accountFixture();
 $mutate($session,$directory,$sharing,$groups);
 try{$policy->authorize('fixture-guest',1,100);}catch(InvalidArgumentException $e){continue;}
 throw new RuntimeException('Unavailable direct grant accepted');
}
[$policy,$session,$directory,$sharing,$groups]=accountFixture();
$sharing->groupsOnly=true;
if($policy->authorize('fixture-guest',1,100)!=='fixture-owner')throw new RuntimeException('Common group denied');
foreach([['fixture-owner',1],['unknown',1],['fixture-guest',4],['fixture-guest',0]] as [$recipient,$days]){
 try{$policy->authorize($recipient,$days,100);}catch(InvalidArgumentException $e){continue;}
 throw new RuntimeException('Invalid direct grant accepted');
}
$sharing->internalEnforced=false;
if($policy->authorize('fixture-guest',30,100)!=='fixture-owner')throw new RuntimeException('Valid app expiry denied');
if(PlanShareData::internalExpires(2,100,2)!==172900)throw new RuntimeException('Incorrect direct grant expiry');
if(PlanShareData::validUid("bad\x00")||PlanShareData::validUid('')||!PlanShareData::validUid('fixture-guest'))throw new RuntimeException('Unexpected UID validation');
echo "Native direct account policy tests OK (isolated doubles)\n";
