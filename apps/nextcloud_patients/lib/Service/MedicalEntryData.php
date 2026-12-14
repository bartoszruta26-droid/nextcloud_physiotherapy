<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;
use InvalidArgumentException;
final class MedicalEntryData {
 public const KINDS=['visit','assessment','treatment','history','examination','diagnosis','recommendation','result','correction'];
 public static function validate(array $input):array {
  $kind=$input['kind']??null;$date=$input['eventDate']??null;$body=$input['body']??null;$corrects=$input['corrects']??null;
  if(!in_array($kind,self::KINDS,true))throw new InvalidArgumentException('Invalid entry type');
  if(!is_string($date)||!preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/D',$date)||substr($date,0,4)==='0000')throw new InvalidArgumentException('Invalid event date');
  $d=\DateTimeImmutable::createFromFormat('!Y-m-d',$date);
  if(!$d||$d->format('Y-m-d')!==$date||$d>new \DateTimeImmutable('today'))throw new InvalidArgumentException('Invalid event date');
  if(!is_string($body)||!mb_check_encoding($body,'UTF-8')||mb_strlen($body)>8000||preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/',$body)||trim($body)==='')throw new InvalidArgumentException('Invalid entry body');
  if($kind==='correction'){
   if(!is_string($corrects)||!preg_match('/^[a-f0-9]{32}$/D',$corrects))throw new InvalidArgumentException('Missing correction target');
  }elseif($corrects!==null&&$corrects!=='')throw new InvalidArgumentException('Unexpected correction target');
  return ['kind'=>$kind,'eventDate'=>$date,'body'=>trim($body),'corrects'=>$kind==='correction'?$corrects:null];
 }
}
