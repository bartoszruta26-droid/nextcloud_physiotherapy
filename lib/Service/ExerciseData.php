<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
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
  $structures=self::muscleIds($input['structures']??[],'structures');
  foreach($structures as $id)if(!isset(self::STRUCTURES[$id]))throw new InvalidArgumentException('Invalid structure');
  $result['structures']=$structures;
  $result['primaryMuscles']=self::muscleIds($input['primaryMuscles']??[],'primaryMuscles');
  $result['secondaryMuscles']=array_values(array_diff(self::muscleIds($input['secondaryMuscles']??[],'secondaryMuscles'),$result['primaryMuscles']));
  return $result;
 }
}