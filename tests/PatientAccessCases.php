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
