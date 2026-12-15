<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use InvalidArgumentException;
final class PlanShareData {
 public static function validId(string $id):bool{return preg_match('/^[a-f0-9]{32}$/D',$id)===1;}
 public static function expires(int $days,int $now):int {
  if($days<1||$days>30||$now<0)throw new InvalidArgumentException('Invalid expiry');
  $seconds=$days*86400;
  if($now>PHP_INT_MAX-$seconds)throw new InvalidArgumentException('Expiry exceeds integer range');
  return $now+$seconds;
 }
 public static function recipient(string $uid,string $recipient):string {
  if($recipient===''||$recipient===$uid||strlen($recipient)>64||!mb_check_encoding($recipient,'UTF-8')||preg_match('/[\x00-\x1f\x7f]/',$recipient))throw new InvalidArgumentException('Invalid recipient');
  return $recipient;
 }
}
