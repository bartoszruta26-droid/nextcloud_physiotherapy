<?php
declare(strict_types=1);
// Included only in the isolated native-policy fixture process.
require_once __DIR__.'/../lib/Service/NativeFileShareOptions.php';
require_once __DIR__.'/../lib/Service/NativePublicPlanFileShare.php';

use OCA\NextcloudPhysiotherapy\Service\NativeFileShareOptions;
use OCA\NextcloudPhysiotherapy\Service\NativePublicPlanFileShare;
use OCA\NextcloudPhysiotherapy\Service\NativePublicPlanPolicy;
use OCA\NextcloudPhysiotherapy\Service\PublicPlanSettings;
use OCA\NextcloudPhysiotherapy\Service\PublicPlanFileExport;
use OCA\NextcloudPhysiotherapy\Service\PublicPlanPreview;
use OCA\NextcloudPhysiotherapy\Service\PlanStore;

final class FixtureNativeShare implements \OCP\Share\IShare {
 public ?\OCP\Files\File $file=null;
 public int $type=0,$permissions=0;
 public string $owner='',$token='synthetic-token';
 public ?string $password=null;
 public ?DateTime $expiry=null;
 public function getNode():?\OCP\Files\File{return $this->file;}
 public function setNode(\OCP\Files\File $file):self{$this->file=$file;return $this;}
 public function setShareType(int $type):self{$this->type=$type;return $this;}
 public function setSharedBy(string $owner):self{$this->owner=$owner;return $this;}
 public function setPermissions(int $permissions):self{$this->permissions=$permissions;return $this;}
 public function setExpirationDate(DateTime $expiry):self{$this->expiry=$expiry;return $this;}
 public function setPassword(?string $password):self{$this->password=$password;return $this;}
 public function getShareType():int{return $this->type;}
 public function getPermissions():int{return $this->permissions;}
 public function getSharedBy():string{return $this->owner;}
 public function getExpirationDate():?DateTime{return $this->expiry;}
 public function getToken():string{return $this->token;}
 public function getPassword():?string{return $this->password;}
}
final class FixtureNativeUrls implements \OCP\IURLGenerator {
 public bool $fail=false;
 public function linkToRouteAbsolute(string $route,array $parameters):string {
  if($this->fail)throw new RuntimeException('fixture');
  if($route!=='files_sharing.sharecontroller.showShare'||$parameters!==['token'=>'synthetic-token'])throw new RuntimeException('Unexpected route');
  return 'https://example.invalid/s/synthetic-token';
 }
}
function fileShareFixture():array {
 $id=str_repeat('a',32);
 $plan=['title'=>'Synthetic','items'=>[['exerciseId'=>$id,'title'=>'Exercise','section'=>'','notes'=>'Private','instructions'=>'Fixture','precautions'=>'','equipment'=>'','sets'=>1,'repetitions'=>2,'durationSeconds'=>0,'restSeconds'=>0]]];
 $preview=new PublicPlanPreview(new PlanStore(['revision'=>2,'data'=>$plan]));
 $data=$preview->prepare('fixture-owner',$id,2);
 $config=new FixtureConfig();$root=new FixtureNativeRoot();$session=new FixtureSession();$manager=new FixtureSharing();$urls=new FixtureNativeUrls();
 $settings=new PublicPlanSettings($config);$policy=new NativePublicPlanPolicy($settings,$manager,$session);
 $export=new PublicPlanFileExport($preview,$root,$session);
 return [new NativePublicPlanFileShare($settings,$policy,$export,$manager,$urls),$config,$root,$manager,$urls,$data['reviewDigest'],$id];
}
foreach([null,''] as $value)if(NativeFileShareOptions::password($value)!==null)throw new RuntimeException('Unexpected absent password');
if(NativeFileShareOptions::password(' test fixture ')!==' test fixture ')throw new RuntimeException('Password altered');
foreach([' ',str_repeat('a',257),"bad\x00","bad\n","\xC3\x28"] as $password){
 try{NativeFileShareOptions::password($password);}catch(InvalidArgumentException $e){continue;}
 throw new RuntimeException('Invalid native password accepted');
}
[$service,$config,$root,$manager,$urls,$digest,$id]=fileShareFixture();
try{$service->create('fixture-owner',$id,2,$digest,true,'fixture-password',1,100);throw new RuntimeException('Disabled feature accepted');}catch(InvalidArgumentException $e){}
$config->values['native_file_links_enabled']='yes';
foreach([[false,'fixture-password',1],[true,null,1],[true,'fixture-password',4]] as [$approved,$password,$days]){
 try{$service->create('fixture-owner',$id,2,$digest,$approved,$password,$days,100);}catch(InvalidArgumentException $e){continue;}
 throw new RuntimeException('Invalid share request accepted');
}
if($root->owners!==[]||$manager->createdShares!==[])throw new RuntimeException('Denied request created file or share');
$result=$service->create('fixture-owner',$id,2,$digest,true,'fixture-password',1,100);
if($result['url']!=='https://example.invalid/s/synthetic-token'||$result['expiresAt']!==86500||$result['passwordProtected']!==true)throw new RuntimeException('Native result mismatch');
if(array_key_exists('password',$result)||array_key_exists('token',$result))throw new RuntimeException('Unexpected response fields');
$share=$manager->createdShares[0];
if($share->permissions!==1||$share->type!==3||$share->owner!=='fixture-owner'||$share->password!=='fixture-hash')throw new RuntimeException('Native share not configured as expected');
if(count($root->folder->files)!==1||str_contains(array_values($root->folder->files)[0],'Private'))throw new RuntimeException('Wrong native copy');
$manager->password=false;
$open=$service->create('fixture-owner',$id,2,$digest,true,null,1,100);
if($open['passwordProtected']!==false)throw new RuntimeException('Optional password configuration mismatch');
foreach([
 static function($share){$share->file=null;},
 static function($share){$share->file=new FixtureNativeFile('fixture-owner',43);},
 static function($share){$share->file=new FixtureNativeFile('other-owner');},
 static function($share){$share->owner='other-owner';},
 static function($share){$share->type=0;},
 static function($share){$share->expiry=new DateTime('@100');},
 static function($share){$share->permissions=31;},
 static function($share){$share->expiry=new DateTime('@86501');},
 static function($share){$share->password=null;},
 static function($share){$share->token='';}
] as $mutate){
 [$service,$config,$root,$manager,$urls,$digest,$id]=fileShareFixture();
 $config->values['native_file_links_enabled']='yes';$manager->nativeMutation=$mutate;
 try{$service->create('fixture-owner',$id,2,$digest,true,'fixture-password',1,100);throw new LogicException('Unexpected successful share');}
 catch(RuntimeException $e){if(count($manager->deletedShares)!==1)throw new RuntimeException('Unexpected share not removed');}
}
[$service,$config,$root,$manager,$urls,$digest,$id]=fileShareFixture();
$config->values['native_file_links_enabled']='yes';$urls->fail=true;
try{$service->create('fixture-owner',$id,2,$digest,true,'fixture-password',1,100);throw new LogicException('Unexpected successful link');}
catch(RuntimeException $e){if(count($manager->deletedShares)!==1)throw new RuntimeException('Share not removed after URL failure');}
[$service,$config,$root,$manager,$urls,$digest,$id]=fileShareFixture();
$config->values['native_file_links_enabled']='yes';$root->folder->fileOwner='other-owner';
try{$service->create('fixture-owner',$id,2,$digest,true,'fixture-password',1,100);throw new LogicException('Unexpected owner accepted');}
catch(RuntimeException $e){if($manager->createdShares!==[])throw new RuntimeException('Wrong owner shared');}
[$service,$config,$root,$manager,$urls,$digest,$id]=fileShareFixture();
$config->values['native_file_links_enabled']='yes';
$manager->failDeletion=true;
$urls->fail=true;
try{
 $service->create('fixture-owner',$id,2,$digest,true,'fixture-password',1,100);
 throw new LogicException('Expected failed link');
}catch(RuntimeException $e){
 if(count($manager->deletedShares)!==1||$e->getMessage()!=='Native link removal unconfirmed. Check sharing in Files.')throw new LogicException('Cleanup failure not reported safely');
}
echo "Native file link fixtures OK\n";
