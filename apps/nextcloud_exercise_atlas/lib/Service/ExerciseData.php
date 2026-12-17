<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Service;
use InvalidArgumentException;
final class ExerciseData {
 public const CATEGORIES=['gymnastics','fitness','rehabilitation','mobility','strength','stretching','balance','coordination','breathing','endurance','stabilization','functional'];
 public static function filterMuscles(array $exercises,array $selected,string $match): array {
  if (!$selected) return $exercises;
  $wanted=array_fill_keys($selected,true);
  return array_values(array_filter($exercises,static function(array $row) use ($wanted,$match): bool {
   $found=[];
   foreach (['primaryMuscles','secondaryMuscles'] as $field) {
    foreach ($row[$field]??[] as $id) {
     if (!isset($wanted[$id])) continue;
     if ($match!=='all') return true;
     $found[$id]=true;
    }
   }
   return count($found)===count($wanted);
  }));
 }
 public static function filter(array $exercises,string $q,string $category,string $muscle='',string $difficulty='',string $equipment=''): array {
  $q=mb_substr(trim($q),0,160,'UTF-8');
  if (!in_array($category,self::CATEGORIES,true)) $category='';
  return array_values(array_filter($exercises,static function(array $e) use ($q,$category,$muscle,$difficulty,$equipment): bool {
   if ($category!=='' && ($e['category']??'')!==$category) return false;
   if ($equipment!=='' && mb_stripos($e['equipment']??'',$equipment,0,'UTF-8')===false) return false;
   if ($difficulty!=='' && ($e['difficulty']??'beginner')!==$difficulty) return false;
   if ($muscle!=='' && !in_array($muscle,$e['primaryMuscles']??[],true) && !in_array($muscle,$e['secondaryMuscles']??[],true)) return false;
   return $q==='' || mb_stripos(implode(' ',[$e['title']??'',$e['bodyRegion']??'',$e['description']??'',$e['equipment']??'',$e['instructions']??'',$e['precautions']??'',implode(' ',$e['primaryMuscles']??[]),implode(' ',$e['secondaryMuscles']??[])]),$q,0,'UTF-8')!==false;
  }));
 }
 public static function order(array $exercises,string $ordering=''): array {
  if (!in_array($ordering,['title','-title','difficulty','-difficulty'],true)) return $exercises;
  $descending=str_starts_with($ordering,'-');
  $field=ltrim($ordering,'-');
  $levels=['beginner'=>0,'intermediate'=>1,'advanced'=>2];
  usort($exercises,static function(array $a,array $b) use ($descending,$field,$levels): int {
   $cmp=$field==='title'
    ? strcmp(mb_strtolower($a['title']??'','UTF-8'),mb_strtolower($b['title']??'','UTF-8'))
    : (($levels[$a['difficulty']??'beginner']??0)<=>($levels[$b['difficulty']??'beginner']??0));
   return $cmp===0?strcmp((string)($a['id']??''),(string)($b['id']??'')):($descending?-$cmp:$cmp);
  });
  return $exercises;
 }
 public static function page(array $exercises,int $offset=0,int $limit=0): array {
  $offset=max(0,$offset);
  return array_slice($exercises,$offset,$limit>0?min(200,$limit):null);
 }
 public static function pageInfo(int $total,int $offset=0,int $limit=20): array {
  $total=max(0,$total);
  $limit=$limit>0?min(200,$limit):20;
  $last=$total>0?intdiv($total-1,$limit)*$limit:0;
  $offset=min($last,intdiv(max(0,$offset),$limit)*$limit);
  return ['total'=>$total,'offset'=>$offset,'limit'=>$limit,'previous'=>$offset>0?$offset-$limit:null,'next'=>$offset<$last?$offset+$limit:null];
 }
 public static function muscleCounts(array $exercises): array {
  $counts=[];
  foreach ($exercises as $e) {
   foreach (self::muscleOptions([$e]) as $id) $counts[$id]=($counts[$id]??0)+1;
  }
  ksort($counts,SORT_STRING);
  return $counts;
 }
 public static function muscleOptions(array $exercises): array {
  $ids=[];
  foreach ($exercises as $e) foreach (['primaryMuscles','secondaryMuscles'] as $field) foreach (($e[$field]??[]) as $id) $ids[$id]=$id;
  ksort($ids,SORT_STRING);
  return array_values($ids);
 }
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