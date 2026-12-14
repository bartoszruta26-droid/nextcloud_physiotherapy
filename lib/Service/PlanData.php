<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use InvalidArgumentException;
final class PlanData {
 public static function text($v,int $limit): string {
  if (!is_string($v)||mb_strlen($v)>$limit) throw new InvalidArgumentException('Invalid text');
  return trim($v);
 }
 public static function validate(array $input,array $catalogue,array $saved=[]): array {
  $title=self::text($input['title']??'',160);
  if ($title==='') throw new InvalidArgumentException('Title required');
  $items=$input['items']??null;
  if (!is_array($items)||!array_is_list($items)||count($items)<1||count($items)>100) throw new InvalidArgumentException('Expected 1–100 exercises');
  $index=array_column($catalogue,null,'id'); $output=[];
  foreach ($items as $item) {
   if (!is_array($item)||!is_string($item['exerciseId']??null)) throw new InvalidArgumentException('Exercise unavailable');
   if (array_key_exists('sourceIndex',$item)) {
    $pos=$item['sourceIndex'];
    if(!is_int($pos)||!isset($saved[$pos])||$saved[$pos]['exerciseId']!==$item['exerciseId'])throw new InvalidArgumentException('Invalid snapshot reference');
    $exercise=$saved[$pos];
   } else {
    if(!isset($index[$item['exerciseId']]))throw new InvalidArgumentException('Exercise unavailable');
    $exercise=$index[$item['exerciseId']];
   }
   $section=self::text($item['section']??'',100);
   $entry=['exerciseId'=>$item['exerciseId'],'section'=>$section,'notes'=>self::text($item['notes']??'',2000),
    'title'=>$exercise['title'],'instructions'=>$exercise['instructions']??'','precautions'=>$exercise['precautions']??'','equipment'=>$exercise['equipment']??''];
   foreach (['sets'=>100,'repetitions'=>1000,'durationSeconds'=>86400,'restSeconds'=>3600] as $k=>$max) {
    $v=$item[$k]??$exercise[$k]??0;
    if (!is_int($v)||$v<0||$v>$max) throw new InvalidArgumentException('Invalid '.$k);
    $entry[$k]=$v;
   }
   $output[]=$entry;
  }
  $result=['title'=>$title,'description'=>self::text($input['description']??'',6000),'items'=>$output];
  if (strlen(json_encode($result,JSON_THROW_ON_ERROR))>500000) throw new InvalidArgumentException('Plan exceeds size limit');
  return $result;
 }
}