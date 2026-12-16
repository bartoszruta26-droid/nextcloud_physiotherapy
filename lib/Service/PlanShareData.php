<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use InvalidArgumentException;
final class PlanShareData {
 public static function validId(string $id):bool{return preg_match('/^[a-f0-9]{32}$/D',$id)===1;}
 public static function validUid(string $uid):bool {
  return $uid!==''&&strlen($uid)<=64&&mb_check_encoding($uid,'UTF-8')&&preg_match('/[\x00-\x1f\x7f]/',$uid)===0;
 }
 public static function expires(int $days,int $now):int {
  if($days<1||$days>30||$now<0)throw new InvalidArgumentException('Invalid expiry');
  $seconds=$days*86400;
  if($now>PHP_INT_MAX-$seconds)throw new InvalidArgumentException('Expiry exceeds integer range');
  return $now+$seconds;
 }
 public static function internalExpires(int $days,int $now,?int $serverMaxDays):int {
  if($serverMaxDays!==null&&($serverMaxDays<1||$days>$serverMaxDays))throw new InvalidArgumentException('Expiry exceeds policy');
  return self::expires($days,$now);
 }
 public static function recipient(string $uid,string $recipient):string {
  if($recipient===$uid||!self::validUid($recipient))throw new InvalidArgumentException('Invalid recipient');
  return $recipient;
 }
}
