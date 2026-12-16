<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

use InvalidArgumentException;

final class NativeFileShareOptions {
 public static function password(?string $value):?string {
  if($value===null||$value==='')return null;
  if(strlen($value)>256||!mb_check_encoding($value,'UTF-8')||preg_match('/[\x00-\x1f\x7f]/',$value)!==0||trim($value)==='')throw new InvalidArgumentException('Invalid link password');
  return $value;
 }
}
