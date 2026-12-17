<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;
use InvalidArgumentException;
final class MedicalEntryData {
 public const KINDS=['visit','assessment','treatment','history','examination','diagnosis','recommendation','result','measurement','functional_scale','correction'];
 public const DETAIL_FIELDS=[
  'history'=>['chiefComplaint'=>1000,'onset'=>1000,'medicalHistory'=>2000,'medications'=>2000,'allergies'=>1000,'functionalLimitations'=>2000],
  'examination'=>['observation'=>2000,'palpation'=>2000,'rangeOfMotion'=>2000,'strength'=>2000,'functionalTests'=>2000,'markerType'=>30,'markerRegion'=>160,'markerSide'=>30,'markerNote'=>500],
  'diagnosis'=>['codeSystem'=>80,'code'=>80,'clinicalReasoning'=>2000],
  'recommendation'=>['activity'=>2000,'homeExercises'=>2000,'followUp'=>1000,'precautions'=>2000],
  'result'=>['testName'=>160,'resultSummary'=>2000,'unit'=>80,'referenceRange'=>160],
  'functional_scale'=>['instrument'=>160,'instrumentVersion'=>80,'score'=>32,'minimum'=>32,'maximum'=>32,'method'=>1000,'context'=>2000],
  'measurement'=>['metric'=>160,'value'=>32,'unit'=>40,'bodyRegion'=>160,'side'=>20,'method'=>1000],
  'treatment'=>['procedure'=>2000,'bodyRegion'=>160,'response'=>2000],
 ];
 private static function trimText(string $value):string {return preg_replace('/^[\p{Z}\t\r\n]+|[\p{Z}\t\r\n]+$/u','',$value);}
 private static function details(string $kind,mixed $raw):array {
  if(!is_array($raw))throw new InvalidArgumentException('Invalid details');
  $allowed=self::DETAIL_FIELDS[$kind]??[];$out=[];
  foreach($raw as $key=>$value){
   if(!is_string($key)||!isset($allowed[$key])||!is_string($value)||!mb_check_encoding($value,'UTF-8')||mb_strlen($value,'UTF-8')>$allowed[$key]||preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/',$value))throw new InvalidArgumentException('Invalid detail');
   $value=self::trimText($value);if($value!=='')$out[$key]=$value;
  }
  if($kind==='diagnosis'&&(isset($out['code'])!==isset($out['codeSystem'])))throw new InvalidArgumentException('Code and code system must be provided together');
  if($kind==='examination' && array_intersect(['markerType','markerRegion','markerSide','markerNote'],array_keys($out))){
   if(!isset($out['markerRegion']) ||
      !in_array($out['markerType']??null,['Uraz','Blizna','Obszar terapii'],true) ||
      !in_array($out['markerSide']??null,['Lewa','Prawa','Obustronnie','Linia pośrodkowa','Nie dotyczy'],true)){
    throw new InvalidArgumentException('Incomplete body marker');
   }
  }
  if($kind==='measurement'){
   if(!isset($out['metric'],$out['value'],$out['unit'],$out['method'])||!preg_match('/^-?(?:0|[1-9][0-9]{0,8})(?:[.,][0-9]{1,6})?$/D',$out['value']))throw new InvalidArgumentException('Invalid measurement');
   if(strcasecmp($out['metric'],'NRS')===0&&!preg_match('/^(?:[0-9]|10)$/D',$out['value']))throw new InvalidArgumentException('Invalid NRS score');
   $metric=strtoupper($out['metric']);
   if($metric==='VAS 100 MM' && ($out['unit']!=='mm'||
      !preg_match('/^(?:(?:0|[1-9][0-9]?)(?:[.,][0-9]{1,6})?|100(?:[.,]0{1,6})?)$/D',$out['value']))){
    throw new InvalidArgumentException('Invalid VAS measurement');
   }
   if(in_array($metric,['ROM CZYNNY','ROM BIERNY','MRC'],true)){
    if(!isset($out['bodyRegion'],$out['side']))throw new InvalidArgumentException('Missing measurement location');
    if($metric==='MRC'){
     if($out['unit']!=='pkt'||!preg_match('/^[0-5]$/D',$out['value']))throw new InvalidArgumentException('Invalid MRC score');
    }elseif($out['unit']!=='°')throw new InvalidArgumentException('Expected degrees');
   }
   $out['value']=str_replace(',','.',$out['value']);
   if(isset($out['side'])&&!in_array($out['side'],['left','right','bilateral','midline','not_applicable'],true))throw new InvalidArgumentException('Invalid side');
  }
  if($kind==='functional_scale'){
   foreach(['instrument','instrumentVersion','score','minimum','maximum','method'] as $k)if(!isset($out[$k]))throw new InvalidArgumentException('Incomplete functional scale');
   foreach(['score','minimum','maximum'] as $k){
    if(!preg_match('/^-?(?:0|[1-9][0-9]{0,5})(?:[.,][0-9]{1,6})?$/D',$out[$k]))throw new InvalidArgumentException('Invalid scale number');
    $out[$k]=str_replace(',','.',$out[$k]);
   }
   if((float)$out['minimum']>=(float)$out['maximum']||(float)$out['score']<(float)$out['minimum']||(float)$out['score']>(float)$out['maximum'])throw new InvalidArgumentException('Score outside declared range');
  }
  return $out;
 }
 public static function validate(array $input):array {
  $kind=$input['kind']??null;$date=$input['eventDate']??null;$body=$input['body']??null;$corrects=$input['corrects']??null;
  if(!in_array($kind,self::KINDS,true))throw new InvalidArgumentException('Invalid entry type');
  if(!is_string($date)||!preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/D',$date)||substr($date,0,4)==='0000')throw new InvalidArgumentException('Invalid event date');
  $d=\DateTimeImmutable::createFromFormat('!Y-m-d',$date);
  if(!$d||$d->format('Y-m-d')!==$date||$d>new \DateTimeImmutable('today'))throw new InvalidArgumentException('Invalid event date');
  if(!is_string($body)||!mb_check_encoding($body,'UTF-8')||mb_strlen($body,'UTF-8')>8000||preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/',$body)||self::trimText($body)==='')throw new InvalidArgumentException('Invalid entry body');
  if($kind==='correction'){
   if(!is_string($corrects)||!preg_match('/^[a-f0-9]{32}$/D',$corrects))throw new InvalidArgumentException('Missing correction target');
  }elseif($corrects!==null&&$corrects!=='')throw new InvalidArgumentException('Unexpected correction target');
  return ['kind'=>$kind,'eventDate'=>$date,'body'=>self::trimText($body),'corrects'=>$kind==='correction'?$corrects:null,'details'=>self::details($kind,$input['details']??[])];
 }
}
