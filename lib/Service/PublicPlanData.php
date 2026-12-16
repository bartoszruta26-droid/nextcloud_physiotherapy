<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use InvalidArgumentException;
final class PublicPlanData {
 public static function validToken(string $token):bool {
  return preg_match('/^[a-f0-9]{64}$/D',$token)===1;
 }
 public static function newToken():string {
  return bin2hex(random_bytes(32));
 }
 public static function digest(string $token):string {
  if(!self::validToken($token))throw new InvalidArgumentException('Invalid token');
  return hash('sha256',$token);
 }
 public static function expires(int $days,int $now):int {
  return PlanShareData::expires($days,$now);
 }
 public static function active(int $expiresAt,int $now,bool $revoked):bool {
  return !$revoked&&$now>=0&&$expiresAt>$now;
 }
 public static function snapshot(array $plan):array {
  $validated=PlanData::importSnapshot(['format'=>'nextcloud-physiotherapy-plan','version'=>1,'plan'=>$plan]);
  $items=[];
  foreach($validated['items'] as $item){
   unset($item['exerciseId'],$item['notes']);
   $items[]=$item;
  }
  return ['title'=>$validated['title'],'items'=>$items];
 }
}
