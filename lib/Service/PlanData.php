<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use InvalidArgumentException;
final class PlanData {
 public static function text($v,int $limit): string {
  if (!is_string($v)||!mb_check_encoding($v,'UTF-8')||mb_strlen($v,'UTF-8')>$limit) throw new InvalidArgumentException('Invalid text');
  return preg_replace('/^[\p{Z}\t\r\n\x00\x0B]+|[\p{Z}\t\r\n\x00\x0B]+$/u','',$v);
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
    $v=array_key_exists($k,$item)?$item[$k]:($exercise[$k]??0);
    if (!is_int($v)||$v<0||$v>$max) throw new InvalidArgumentException('Invalid '.$k);
    $entry[$k]=$v;
   }
   $output[]=$entry;
  }
  $result=['title'=>$title,'description'=>self::text($input['description']??'',6000),'items'=>$output];
  if (strlen(json_encode($result,JSON_THROW_ON_ERROR))>500000) throw new InvalidArgumentException('Plan exceeds size limit');
  return $result;
 }
 public static function importSnapshot(array $document): array {
  if(array_diff(array_keys($document),['format','version','plan'])||($document['format']??null)!=='nextcloud-physiotherapy-plan'||($document['version']??null)!==1||!is_array($document['plan']??null))throw new InvalidArgumentException('Unsupported plan format');
  $p=$document['plan'];
  if(array_diff(array_keys($p),['title','description','items']))throw new InvalidArgumentException('Unexpected plan field');
  $title=self::text($p['title']??'',160);$items=$p['items']??null;
  if($title===''||!is_array($items)||!array_is_list($items)||count($items)<1||count($items)>100)throw new InvalidArgumentException('Invalid imported plan');
  $result=['title'=>$title,'description'=>self::text($p['description']??'',6000),'items'=>[]];
  foreach($items as $item){
   if(!is_array($item)||array_diff(array_keys($item),['exerciseId','title','section','notes','instructions','precautions','equipment','sets','repetitions','durationSeconds','restSeconds']))throw new InvalidArgumentException('Unexpected item field');
   $id=$item['exerciseId']??null;
   if(!is_string($id)||!preg_match('/^[a-f0-9]{32}$/D',$id))throw new InvalidArgumentException('Invalid exercise reference');
   $out=['exerciseId'=>$id];
   foreach(['title'=>160,'section'=>100,'notes'=>2000,'instructions'=>16000,'precautions'=>6000,'equipment'=>1000] as $k=>$max)$out[$k]=self::text($item[$k]??'',$max);
   if($out['title']==='')throw new InvalidArgumentException('Missing exercise title');
   foreach(['sets'=>100,'repetitions'=>1000,'durationSeconds'=>86400,'restSeconds'=>3600] as $k=>$max){
    $v=array_key_exists($k,$item)?$item[$k]:0;if(!is_int($v)||$v<0||$v>$max)throw new InvalidArgumentException('Invalid dose');
    $out[$k]=$v;
   }
   $result['items'][]=$out;
  }
  if(strlen(json_encode($result,JSON_THROW_ON_ERROR))>500000)throw new InvalidArgumentException('Plan exceeds size limit');
  return $result;
 }
}
