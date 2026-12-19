<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Service;
use InvalidArgumentException;
final class ExerciseData {
 public const STRUCTURES = [
  'shoulder-left' => ['Staw ramienny · lewa strona (widok kostny)', 'FJ3262,FJ3279'],
  'shoulder-right' => ['Staw ramienny · prawa strona (widok kostny)', 'FJ3368,FJ3384'],
  'acromioclavicular-left' => ['Staw barkowo-obojczykowy · lewa strona (widok kostny)', 'FJ3237,FJ3279'],
  'acromioclavicular-right' => ['Staw barkowo-obojczykowy · prawa strona (widok kostny)', 'FJ3362,FJ3384'],
  'elbow-left' => ['Staw łokciowy · lewa strona (widok kostny)', 'FJ3262,FJ3277,FJ3286'],
  'elbow-right' => ['Staw łokciowy · prawa strona (widok kostny)', 'FJ3368,FJ3349,FJ3391'],
  'radiocarpal-left' => ['Staw promieniowo-nadgarstkowy · lewa strona (widok kostny)', 'FJ3277,FJ3278,FJ3268,FJ3285'],
  'radiocarpal-right' => ['Staw promieniowo-nadgarstkowy · prawa strona (widok kostny)', 'FJ3349,FJ3383,FJ3374,FJ3390'],
  'hip-left' => ['Staw biodrowy · lewa strona (widok kostny)', 'FJ3288,FJ3259'],
  'hip-right' => ['Staw biodrowy · prawa strona (widok kostny)', 'FJ3152,FJ3365'],
  'knee-left' => ['Staw kolanowy · lewa strona (widok kostny)', 'FJ3259,FJ3282,FJ3275'],
  'knee-right' => ['Staw kolanowy · prawa strona (widok kostny)', 'FJ3365,FJ3387,FJ3381'],
  'acl-left' => ['Więzadło krzyżowe przednie · lewa strona (widok kostny)', 'FJ3259,FJ3282'],
  'acl-right' => ['Więzadło krzyżowe przednie · prawa strona (widok kostny)', 'FJ3365,FJ3387'],
  'pcl-left' => ['Więzadło krzyżowe tylne · lewa strona (widok kostny)', 'FJ3259,FJ3282'],
  'pcl-right' => ['Więzadło krzyżowe tylne · prawa strona (widok kostny)', 'FJ3365,FJ3387'],
  'patellar-ligament-left' => ['Więzadło rzepki · lewa strona (widok kostny)', 'FJ3275,FJ3282'],
  'patellar-ligament-right' => ['Więzadło rzepki · prawa strona (widok kostny)', 'FJ3381,FJ3387'],
  'ankle-left' => ['Staw skokowy górny · lewa strona (widok kostny)', 'FJ3282,FJ3260,FJ3280'],
  'ankle-right' => ['Staw skokowy górny · prawa strona (widok kostny)', 'FJ3387,FJ3366,FJ3385'],
  'subtalar-left' => ['Staw skokowy tylny · lewa strona (widok kostny)', 'FJ3280,FJ3256'],
  'subtalar-right' => ['Staw skokowy tylny · prawa strona (widok kostny)', 'FJ3385,FJ3360'],
  'temporomandibular-left' => ['Staw skroniowo-żuchwowy · lewa strona (widok kostny)', 'FJ6391,FJ6399'],
  'temporomandibular-right' => ['Staw skroniowo-żuchwowy · prawa strona (widok kostny)', 'FJ6478,FJ6399'],
  'sacroiliac-left' => ['Staw krzyżowo-biodrowy · lewa strona (widok kostny)', 'FJ3288,FJ6484'],
  'sacroiliac-right' => ['Staw krzyżowo-biodrowy · prawa strona (widok kostny)', 'FJ3152,FJ6484'],
  'achilles-left' => ['Ścięgno Achillesa · lewa strona', 'FJ1405M'],
  'achilles-right' => ['Ścięgno Achillesa · prawa strona', 'FJ1405'],
  'long-plantar-left' => ['Więzadło podeszwowe długie · lewa strona', 'FJ1424M'],
  'long-plantar-right' => ['Więzadło podeszwowe długie · prawa strona', 'FJ1424'],
  'flexor-retinaculum-left' => ['Troczek zginaczy nadgarstka · lewa strona', 'FJ1471M'],
  'flexor-retinaculum-right' => ['Troczek zginaczy nadgarstka · prawa strona', 'FJ1471'],
  'inguinal-left' => ['Więzadło pachwinowe · lewa strona', 'FJ7211'],
  'inguinal-right' => ['Więzadło pachwinowe · prawa strona', 'FJ7307'],
  'stylomandibular-left' => ['Więzadło rylcowo-żuchwowe · lewa strona', 'FJ7248'],
  'stylomandibular-right' => ['Więzadło rylcowo-żuchwowe · prawa strona', 'FJ7347'],
  'stylohyoid-left' => ['Więzadło rylcowo-gnykowe · lewa strona', 'FJ2763'],
  'stylohyoid-right' => ['Więzadło rylcowo-gnykowe · prawa strona', 'FJ2764'],
 ];
 public const CATEGORIES=['gymnastics','fitness','rehabilitation','mobility','strength','stretching','balance','coordination','breathing','endurance','stabilization','functional'];
 public static function structureSelection(array $ids): array {
  $known=[];
  foreach ($ids as $id) {
   if (is_string($id) && isset(self::STRUCTURES[$id])) $known[$id]=true;
  }
  return array_keys($known);
 }

 public static function anatomyCoverage(array $rows): array {
  $counts=array_fill_keys(array_keys(self::STRUCTURES),0);
  $primary=[]; $secondary=[]; $unlinked=0; $noPrimary=0;
  foreach ($rows as $row) {
   $keys=self::structureSelection($row['structures']??[]);
   if (!$keys) ++$unlinked;
   foreach ($keys as $key) ++$counts[$key];
   if (empty($row['primaryMuscles'])) ++$noPrimary;
   foreach (array_unique($row['primaryMuscles']??[]) as $id) $primary[$id]=($primary[$id]??0)+1;
   foreach (array_unique($row['secondaryMuscles']??[]) as $id) $secondary[$id]=($secondary[$id]??0)+1;
  }
  return ['total'=>count($rows),'counts'=>$counts,'unlinked'=>$unlinked,
   'noPrimary'=>$noPrimary,'primary'=>$primary,'secondary'=>$secondary];
 }

 public static function filterStructures(array $rows,array $ids,string $mode): array {
  $selected=self::structureSelection($ids);
  if (!$selected) return $rows;
  return array_values(array_filter($rows,static function(array $row) use ($selected,$mode): bool {
   $count=count(array_intersect($selected,$row['structures']??[]));
   return $mode==='all' ? $count===count($selected) : $count>0;
  }));
 }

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
  $structures=self::muscleIds($input['structures']??[],'structures');
  foreach($structures as $id)if(!isset(self::STRUCTURES[$id]))throw new InvalidArgumentException('Invalid structure');
  $result['structures']=$structures;
  $result['primaryMuscles']=self::muscleIds($input['primaryMuscles']??[],'primaryMuscles');
  $result['secondaryMuscles']=array_values(array_diff(self::muscleIds($input['secondaryMuscles']??[],'secondaryMuscles'),$result['primaryMuscles']));
  return $result;
 }
}