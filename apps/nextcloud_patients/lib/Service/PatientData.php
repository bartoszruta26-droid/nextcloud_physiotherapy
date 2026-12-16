<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;
use InvalidArgumentException;
final class PatientData {
 public static function validate(array $input): array {
  $out=[];
  foreach(['givenName'=>100,'familyName'=>100,'birthDate'=>10,'phone'=>40,'email'=>254,
   'preferredName'=>100,'preferredLanguage'=>60,'preferredContact'=>9] as $k=>$max){
   $v=array_key_exists($k,$input)?$input[$k]:'';
   if(!is_string($v)||!mb_check_encoding($v,'UTF-8')||mb_strlen($v,'UTF-8')>$max||preg_match('/\p{Cc}/u',$v))throw new InvalidArgumentException('Invalid '.$k);
   $out[$k]=preg_replace('/^\p{Z}+|\p{Z}+$/u','',$v);
  }
  if(!preg_match('/[^\p{Z}\p{Cf}]/u',$out['givenName'])||!preg_match('/[^\p{Z}\p{Cf}]/u',$out['familyName']))throw new InvalidArgumentException('Name required');
  $date=$out['birthDate'];
  if($date!==''){
   $d=\DateTimeImmutable::createFromFormat('!Y-m-d',$date);
   if(substr($date,0,4)==='0000'||!$d||$d->format('Y-m-d')!==$date||$d>new \DateTimeImmutable('today'))throw new InvalidArgumentException('Invalid birthDate');
  }
  if($out['email']!==''&&!filter_var($out['email'],FILTER_VALIDATE_EMAIL))throw new InvalidArgumentException('Invalid email');
  if(!in_array($out['preferredContact'],['','phone','email','in_person'],true))throw new InvalidArgumentException('Invalid preferredContact');
  return $out;
 }
}