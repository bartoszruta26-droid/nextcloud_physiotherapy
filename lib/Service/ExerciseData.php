<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use InvalidArgumentException;
final class ExerciseData {
 public const CATEGORIES=['gymnastics','fitness','rehabilitation'];
 private static function muscleIds(mixed $value,string $field): array {
  if (!is_array($value)||!array_is_list($value)||count($value)>32) throw new InvalidArgumentException('Invalid '.$field);
  foreach ($value as $id) {
   if (!is_string($id)||strlen($id)>100||!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D',$id)) throw new InvalidArgumentException('Invalid '.$field);
  }
  return array_values(array_unique($value));
 }
 public static function validate(array $input): array {
  $result=[];
  foreach (['title'=>160,'description'=>12000,'instructions'=>16000,'precautions'=>6000,'equipment'=>1000,'bodyRegion'=>160,'mediaReference'=>1000] as $key=>$max) {
   $v=$input[$key]??'';
   if (!is_string($v) || !mb_check_encoding($v,'UTF-8') || mb_strlen($v,'UTF-8')>$max || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/',$v)) throw new InvalidArgumentException('Invalid '.$key);
   $result[$key]=preg_replace('/^[\p{Z}\t\r\n\x00\x0B]+|[\p{Z}\t\r\n\x00\x0B]+$/u','',$v);
  }
  if ($result['title']==='') throw new InvalidArgumentException('Title is required');
  $category=$input['category']??'';
  if (!in_array($category,self::CATEGORIES,true)) throw new InvalidArgumentException('Invalid category');
  $result['category']=$category;
  $difficulty=$input['difficulty']??'beginner';
  if (!in_array($difficulty,['beginner','intermediate','advanced'],true)) throw new InvalidArgumentException('Invalid difficulty');
  $result['difficulty']=$difficulty;
  foreach (['sets'=>100,'repetitions'=>1000,'durationSeconds'=>86400,'restSeconds'=>3600] as $key=>$max) {
   $v=$input[$key]??0;
   if (!is_int($v)||$v<0||$v>$max) throw new InvalidArgumentException('Invalid '.$key);
   $result[$key]=$v;
  }
  $result['primaryMuscles']=self::muscleIds($input['primaryMuscles']??[],'primaryMuscles');
  $result['secondaryMuscles']=array_values(array_diff(self::muscleIds($input['secondaryMuscles']??[],'secondaryMuscles'),$result['primaryMuscles']));
  return $result;
 }
}