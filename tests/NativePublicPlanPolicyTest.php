<?php
declare(strict_types=1);

// Minimal isolated doubles for the owner-session policy.
// This file must run outside a bootstrapped Nextcloud instance.
namespace OCP {
 interface IConfig { public function getAppValue(string $app,string $key,string $default=''):string; }
 interface IUserSession { public function getUser():?object; }
 interface IUser { public function isEnabled():bool; public function getUID():string; }
 interface IUserManager { public function get(string $uid):?IUser; }
 interface IGroupManager { public function getUserGroupIds(IUser $user):array; }
 interface IURLGenerator { public function linkToRouteAbsolute(string $route,array $parameters):string; }
 final class Constants { public const PERMISSION_READ=1; }
}
namespace OCP\Share {
 interface IShare {public const TYPE_LINK=3;}
 interface IManager {
  public function newShare():IShare;
  public function createShare(IShare $share):IShare;
  public function deleteShare(IShare $share):void;
  public function shareApiEnabled():bool;
  public function sharingDisabledForUser(?string $uid):bool;
  public function shareApiAllowLinks():bool;
  public function shareApiLinkDefaultExpireDateEnforced():bool;
  public function shareApiLinkDefaultExpireDate():bool;
  public function shareApiLinkDefaultExpireDays():int;
  public function shareApiLinkEnforcePassword():bool;
  public function currentUserCanEnumerateTargetUser(?\OCP\IUser $owner,\OCP\IUser $target):bool;
  public function shareWithGroupMembersOnly():bool;
  public function shareApiInternalDefaultExpireDateEnforced():bool;
  public function shareApiInternalDefaultExpireDate():bool;
  public function shareApiInternalDefaultExpireDays():int;
 }
}
namespace {
 require_once __DIR__.'/PublicPlanPolicyTest.php';
 require_once __DIR__.'/../lib/Service/PublicPlanSettings.php';
 require_once __DIR__.'/../lib/Service/NativePublicPlanPolicy.php';

 use OCA\NextcloudPhysiotherapy\Service\NativePublicPlanPolicy;
 use OCA\NextcloudPhysiotherapy\Service\PublicPlanSettings;

 final class FixtureConfig implements \OCP\IConfig {
  public array $values=['public_plans_enabled'=>'yes','public_plans_max_days'=>'7'];
  public function getAppValue(string $app,string $key,string $default=''):string {
   if($app!=='nextcloud_physiotherapy')throw new \RuntimeException('Unexpected app');
   return $this->values[$key]??$default;
  }
 }
 final class FixtureUser implements \OCP\IUser {
  public function __construct(public bool $enabled=true,public string $uid='fixture-owner') {}
  public function isEnabled():bool{return $this->enabled;}
  public function getUID():string{return $this->uid;}
 }
 final class FixtureSession implements \OCP\IUserSession {
  public ?object $user;
  public function __construct(){ $this->user=new FixtureUser(); }
  public function getUser():?object{return $this->user;}
 }
 final class FixtureSharing implements \OCP\Share\IManager {
  public bool $enabled=true,$excluded=false,$links=true,$enforced=true,$expiry=true,$password=true;
  public int $days=3;
  public bool $enumerate=true,$groupsOnly=false,$internalEnforced=true,$internalExpiry=true;
  public int $internalDays=3;
  public array $createdShares=[],$deletedShares=[];
  public bool $failDeletion=false;
  public $nativeMutation=null;
  public function newShare():\OCP\Share\IShare{return new FixtureNativeShare();}
  public function createShare(\OCP\Share\IShare $share):\OCP\Share\IShare{
   if($share->password!==null)$share->password='fixture-hash';
   $this->createdShares[]=$share;if($this->nativeMutation!==null)($this->nativeMutation)($share);
   return $share;
  }
  public function deleteShare(\OCP\Share\IShare $share):void{$this->deletedShares[]=$share;if($this->failDeletion)throw new RuntimeException("synthetic-token");}
  public function shareApiEnabled():bool{return $this->enabled;}
  public function sharingDisabledForUser(?string $uid):bool{return $this->excluded;}
  public function shareApiAllowLinks():bool{return $this->links;}
  public function shareApiLinkDefaultExpireDateEnforced():bool{return $this->enforced;}
  public function shareApiLinkDefaultExpireDate():bool{return $this->expiry;}
  public function shareApiLinkDefaultExpireDays():int{return $this->days;}
  public function shareApiLinkEnforcePassword():bool{return $this->password;}
  public function currentUserCanEnumerateTargetUser(?\OCP\IUser $owner,\OCP\IUser $target):bool{return $this->enumerate;}
  public function shareWithGroupMembersOnly():bool{return $this->groupsOnly;}
  public function shareApiInternalDefaultExpireDateEnforced():bool{return $this->internalEnforced;}
  public function shareApiInternalDefaultExpireDate():bool{return $this->internalExpiry;}
  public function shareApiInternalDefaultExpireDays():int{return $this->internalDays;}
 }
 function fixture():array {
  $config=new FixtureConfig();$sharing=new FixtureSharing();$session=new FixtureSession();
  return [new NativePublicPlanPolicy(new PublicPlanSettings($config),$sharing,$session),$config,$sharing,$session];
 }
 [$policy]=fixture();
 if($policy->expiry('fixture-owner',true,3,100)!==259300)throw new \RuntimeException('Valid owner policy rejected');
 foreach ([
  static function($c,$s,$u){$u->user=null;},
  static function($c,$s,$u){$u->user->enabled=false;},
  static function($c,$s,$u){unset($c->values['public_plans_enabled']);},
  static function($c,$s,$u){$c->values['public_plans_max_days']='invalid';},
  static function($c,$s,$u){$s->enabled=false;},
  static function($c,$s,$u){$s->excluded=true;},
  static function($c,$s,$u){$s->links=false;},
  static function($c,$s,$u){$s->expiry=false;},
  static function($c,$s,$u){$s->days=0;}
 ] as $mutation) {
  [$policy,$config,$sharing,$session]=fixture();
  $mutation($config,$sharing,$session);
  try{$policy->expiry('fixture-owner',true,1,100);}catch(\InvalidArgumentException $e){continue;}
  throw new \RuntimeException('Unavailable publication accepted');
 }
 [$policy]=fixture();
 foreach([['other-owner',true,1],['fixture-owner',false,1],['fixture-owner',true,4]] as [$owner,$password,$days]){
  try{$policy->expiry($owner,$password,$days,100);}catch(\InvalidArgumentException $e){continue;}
  throw new \RuntimeException('Invalid owner request accepted');
 }
 [$policy,$config,$sharing]=fixture();
 $sharing->enforced=false;$sharing->password=false;
 if($policy->expiry('fixture-owner',false,7,100)!==604900)throw new \RuntimeException('Valid app maximum rejected');
 echo "Native policy adapter tests OK (isolated doubles)\n";
 require __DIR__.'/NativeAccountPlanPolicyCases.php';
 require __DIR__.'/PublicPlanFileExportCases.php';
 require __DIR__.'/NativePublicPlanFileShareCases.php';
}
