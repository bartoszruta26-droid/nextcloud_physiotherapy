<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;

use InvalidArgumentException;

final class NeurologicalExam {
 public const CATEGORIES=['reflex','sensation','coordination','peripheral_nerve','dermatome','myotome'];
 private static function field(array $row,string $name,int $limit):string {
  $value=$row[$name]??'';
  if(!is_string($value)||!mb_check_encoding($value,'UTF-8')||mb_strlen($value,'UTF-8')>$limit||
   preg_match('/[\x00-\x1f\x7f]/',$value))throw new InvalidArgumentException('Invalid neurological field');
  return preg_replace('/^[\p{Z}\s]+|[\p{Z}\s]+$/u','',$value);
 }
 public static function validate(array $input):array {
  $rows=$input['observations']??null;
  if(array_diff(array_keys($input),['observations'])||!is_array($rows)||!array_is_list($rows)||
   count($rows)<1||count($rows)>40)throw new InvalidArgumentException('Expected 1–40 observations');
  $seen=[];$result=[];
  foreach($rows as $item){
   if(!is_array($item)||array_diff(array_keys($item),['category','region','method','left','right','central','structure']))
    throw new InvalidArgumentException('Unknown observation field');
   $row=[];
   foreach(['category'=>24,'region'=>160,'method'=>160,'left'=>240,'right'=>240,'central'=>240,'structure'=>16] as $key=>$limit)
    $row[$key]=self::field($item,$key,$limit);
   if(!in_array($row['category'],self::CATEGORIES,true)||$row['region']===''||$row['method']===''||
    ($row['structure']!==''&&!preg_match('/^FJ[0-9]{4}M?$/D',$row['structure'])))
    throw new InvalidArgumentException('Invalid neurological observation');
   $paired=$row['left']!==''||$row['right']!=='';
   if($paired===($row['central']!==''))throw new InvalidArgumentException('Specify sides or a non-lateral finding');
   $key=self::key($row);
   if(isset($seen[$key]))throw new InvalidArgumentException('Duplicate observation');
   $seen[$key]=true;$result[]=$row;
  }
  if(strlen(json_encode($result,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE))>48000)
   throw new InvalidArgumentException('Examination too large');
  return ['observations'=>$result];
 }
 public static function key(array $row):string {
  return json_encode([$row['category'],$row['region'],$row['method'],$row['structure'],$row['central']!==''],JSON_THROW_ON_ERROR);
 }
}
