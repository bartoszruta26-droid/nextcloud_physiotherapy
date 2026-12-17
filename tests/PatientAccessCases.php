<?php
declare(strict_types=1);
namespace OCP {
 interface IUserSession {public function getUser():?object;}
 interface IGroupManager {public function isInGroup(string $uid,string $group):bool;}
}
namespace {
 require_once __DIR__.'/../apps/nextcloud_patients/lib/Service/Access.php';
 use OCA\NextcloudPatients\Service\Access;
 $session=new class implements \OCP\IUserSession {
  public bool $logged=false,$enabled=true;
  public function getUser():?object{return $this->logged?$this:null;}
  public function isEnabled():bool{return $this->enabled;}
  public function getUID():string{return 'synthetic';}
 };
 $groups=new class implements \OCP\IGroupManager {
  public array $ids=[];
  public function isInGroup(string $uid,string $group):bool{return $uid==='synthetic'&&in_array($group,$this->ids,true);}
 };
 $access=new Access($session,$groups);
 $check=static function(?string $role,array $actions)use($access){
  if($access->role()!==$role)throw new RuntimeException('Unexpected role');
  foreach(['read','append','manage','unknown'] as $action){
   if($access->uid($action)!==(in_array($action,$actions,true)?'synthetic':null))throw new RuntimeException('Unexpected access: '.$action);
  }
 };
 $check(null,[]);
 $session->logged=true;
 $groups->ids=['physio-patients-documentation','physio-patients-readonly'];
 $check(null,[]);
 $groups->ids[]='physio-clinicians';
 $check('read',['read']);
 $groups->ids=['physio-clinicians','physio-patients-documentation'];
 $check('append',['read','append']);
 $groups->ids=['physio-clinicians'];
 $check('manage',['read','append','manage']);
 $session->enabled=false;
 $check(null,[]);
 $session->enabled=true;
 $groups->ids=[];
 $check(null,[]);
}

namespace OCP {
 interface IRequest {}
 interface IDBConnection {}
}
namespace OCP\App {
 interface IAppManager {}
}
namespace OCP\AppFramework {
 class Controller {public function __construct(string $app,\OCP\IRequest $request){}}
}
namespace OCP\AppFramework\Http {
 class JSONResponse {
  public array $headers=[];
  public function __construct(public array $data,public int $status){}
  public function addHeader(string $name,string $value):void{$this->headers[$name]=$value;}
 }
}
namespace {
 require_once __DIR__.'/../apps/nextcloud_patients/lib/Service/PatientStore.php';
 require_once __DIR__.'/../apps/nextcloud_patients/lib/Controller/PatientController.php';
 // No database or companion methods: denied requests must stop before either.
 $db=new class implements \OCP\IDBConnection {};
 $controller=new \OCA\NextcloudPatients\Controller\PatientController(
  new class implements \OCP\IRequest {},$access,
  new \OCA\NextcloudPatients\Service\PatientStore($db),
  new class implements \OCP\App\IAppManager {},$db
 );
 $id=str_repeat('a',32);
 $manage=['create'=>[[]],'update'=>[$id,1,[]],'archive'=>[$id,1],'restore'=>[$id,1]];
 $writes=$manage+['medicalAppend'=>[$id,1,['sourcePlans'=>[$id.':1']]]];
 $all=$writes+['index'=>[],'auditHistory'=>[$id],'medicalIndex'=>[$id],'measurementHistory'=>[$id]];
 $deny=static function(array $calls)use($controller){
  foreach($calls as $method=>$arguments){
   $reply=$controller->$method(...$arguments);
   if($reply->status!==403 || $reply->data!==['error'=>'Forbidden'] ||
      ($reply->headers['Cache-Control']??null)!=='no-store')throw new RuntimeException('Unexpected response for '.$method);
  }
 };
 $groups->ids=['physio-clinicians','physio-patients-documentation'];
 $deny($manage);
 $groups->ids[]='physio-patients-readonly';
 $deny($writes);
 $groups->ids=['physio-patients-readonly'];
 $deny($all);
 $groups->ids=['physio-clinicians'];
 $session->enabled=false;
 $deny($all);
 $session->logged=false;
 $deny($all);
}
