<?php
declare(strict_types=1);
// Isolated fixture included after NativePublicPlanPolicyTest.php defines session doubles.
// Never load in a bootstrapped Nextcloud process.
namespace OCP\Files {
 interface IRootFolder {public function getUserFolder(string $uid):object;}
 interface File {public function getOwner():?\OCP\IUser;public function getId():int;}
}
namespace OCA\NextcloudPhysiotherapy\Service {
 final class PlanStore {
  public function __construct(private array $stored){}
  public function find(string $owner,string $id):?array {
   return $owner==='fixture-owner'&&$id===str_repeat('a',32)?$this->stored:null;
  }
 }
}
namespace {
 require_once __DIR__.'/../lib/Service/PublicPlanText.php';
 require_once __DIR__.'/../lib/Service/PublicPlanPreview.php';
 require_once __DIR__.'/../lib/Service/PublicPlanFileExport.php';

 use OCA\NextcloudPhysiotherapy\Service\PlanStore;
 use OCA\NextcloudPhysiotherapy\Service\PublicPlanPreview;
 use OCA\NextcloudPhysiotherapy\Service\PublicPlanFileExport;
 use OCA\NextcloudPhysiotherapy\Service\PublicPlanText;

 final class FixtureNativeFile implements \OCP\Files\File {
  public function __construct(private string $owner,private int $id=42){}
  public function getOwner():?\OCP\IUser{return new FixtureUser(true,$this->owner);}
  public function getId():int{return $this->id;}
 }
 final class FixtureNativeFolder {
  public array $files=[];
  public string $fileOwner='fixture-owner';
  public function getNonExistingName(string $name):string{return $name;}
  public function newFile(string $name,string $text):\OCP\Files\File{$this->files[$name]=$text;return new FixtureNativeFile($this->fileOwner);}
 }
 final class FixtureNativeRoot implements \OCP\Files\IRootFolder {
  public array $owners=[];
  public FixtureNativeFolder $folder;
  public function __construct(){$this->folder=new FixtureNativeFolder();}
  public function getUserFolder(string $uid):object{$this->owners[]=$uid;return $this->folder;}
 }
 $id=str_repeat('a',32);
 $plan=['title'=>'Synthetic plan','description'=>'Private description','items'=>[['exerciseId'=>$id,'title'=>'Synthetic exercise','section'=>'Warmup','notes'=>'Private note','instructions'=>"A\r\nB",'precautions'=>'Fixture','equipment'=>'Chair','sets'=>2,'repetitions'=>3,'durationSeconds'=>5,'restSeconds'=>2]]];
 $preview=new PublicPlanPreview(new PlanStore(['revision'=>2,'data'=>$plan]));
 $data=$preview->prepare('fixture-owner',$id,2);
 $expected="Synthetic plan\n\n1. Synthetic exercise\nSekcja: Warmup\nInstrukcja: A\nB\nŚrodki ostrożności: Fixture\nSprzęt: Chair\nSerie: 2\nPowtórzenia: 3\nCzas (s): 5\nPrzerwa (s): 2\n";
 if($data['text']!==$expected||$data['reviewDigest']!==hash('sha256',$expected))throw new RuntimeException('Canonical handout differs');
 if(str_contains($data['text'],'Private')||str_contains($data['text'],$id))throw new RuntimeException('Private field in export');
 $root=new FixtureNativeRoot();$session=new FixtureSession();
 $service=new PublicPlanFileExport($preview,$root,$session);
 foreach([
  ['fixture-owner',$id,2,$data['reviewDigest'],false],
  ['fixture-owner',$id,1,$data['reviewDigest'],true],
  ['fixture-owner',$id,2,str_repeat('b',64),true],
  ['another-owner',$id,2,$data['reviewDigest'],true],
  ['fixture-owner',$id,2,'invalid',true]
 ] as $args){
  try{$service->saveText(...$args);}catch(InvalidArgumentException $e){continue;}
  throw new RuntimeException('Unapproved export accepted');
 }
 if($root->owners!==[]||$root->folder->files!==[])throw new RuntimeException('Rejected export touched Files');
 $result=$service->saveText('fixture-owner',$id,2,$data['reviewDigest'],true);
 if($result['shared']!==false||$result['revision']!==2||$result['fileId']!==42||preg_match('/^konspekt-cwiczen-[a-f0-9]{16}\.txt$/D',$result['name'])!==1)throw new RuntimeException('Unexpected file result');
 if($root->owners!==['fixture-owner']||$root->folder->files!==[$result['name']=>$expected])throw new RuntimeException('Wrong native file write');
 $session->user=null;
 try{$service->saveText('fixture-owner',$id,2,$data['reviewDigest'],true);}catch(InvalidArgumentException $e){
  if(count($root->folder->files)!==1)throw new RuntimeException('Unexpected anonymous file write');
  echo "Native Files export fixtures OK\n";return;
 }
 throw new RuntimeException('Anonymous export accepted');
}
