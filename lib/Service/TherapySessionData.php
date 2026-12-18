<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

use InvalidArgumentException;

/** Pure validation of patient-reported outcomes against a trusted plan snapshot.
 * Authorization and persistence must be performed by the calling service.
 */
final class TherapySessionData {
 public static function normalize(array $input, array $items): array {
  $status=$input['status']??null;
  if(!in_array($status,['completed','interrupted'],true) || count($items)<1 || count($items)>100) {
   throw new InvalidArgumentException('Invalid session');
  }
  $results=$input['results']??null;
  if(!is_array($results)||!array_is_list($results)||count($results)>count($items)) {
   throw new InvalidArgumentException('Invalid exercise results');
  }
  $seen=[];$normalized=[];
  foreach($results as $row){
   if(!is_array($row))throw new InvalidArgumentException('Invalid result');
   $index=$row['index']??null;
   if(!is_int($index)||$index<0||!array_key_exists($index,$items)||isset($seen[$index]))throw new InvalidArgumentException('Invalid exercise index');
   $seen[$index]=true;
   $done=$row['completed']??null;
   if(!is_bool($done))throw new InvalidArgumentException('Invalid completion');
   $normalized[]=[
    'index'=>$index,'completed'=>$done,
    'repetitions'=>self::number($row['repetitions']??null,10000),
    'difficulty'=>self::number($row['difficulty']??null,10),
    'painBefore'=>self::number($row['painBefore']??null,10),
    'painAfter'=>self::number($row['painAfter']??null,10),
    'comment'=>self::comment($row['comment']??''),
   ];
  }
  if($status==='completed' && (count($normalized)!==count($items)||in_array(false,array_column($normalized,'completed'),true)))throw new InvalidArgumentException('Incomplete session');
  usort($normalized,static fn(array $a,array $b):int=>$a['index']<=>$b['index']);
  return ['status'=>$status,'results'=>$normalized,'comment'=>self::comment($input['comment']??'')];
 }
 private static function number(mixed $value,int $max):?int {
  if($value===null)return null;
  if(!is_int($value)||$value<0||$value>$max)throw new InvalidArgumentException('Invalid measurement');
  return $value;
 }
 private static function comment(mixed $value):string {
  if(!is_string($value)||strlen($value)>4000||preg_match('//u',$value)!==1)throw new InvalidArgumentException('Invalid comment');
  return trim($value);
 }
}
