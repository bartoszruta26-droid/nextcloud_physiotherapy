<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;
use InvalidArgumentException;
final class MedicalEntryData {
 public const SCALE_PRESETS = [
  'Barthel Index'=>['version'=>'BI 0–100','max'=>100,'step'=>5],
  'Berg Balance Scale'=>['version'=>'BBS 14','max'=>56,'step'=>1],
  'Tinetti'=>['version'=>'POMA 0–28','max'=>28,'step'=>1],
  'NIHSS'=>['version'=>'NIHSS 0–42','max'=>42,'step'=>1],
 ];
 public const KINDS=['visit','assessment','treatment','history','examination','neurology','diagnosis','recommendation','result','measurement','functional_scale','correction'];
 public const DETAIL_FIELDS=[
  'history'=>['chiefComplaint'=>1000,'onset'=>1000,'medicalHistory'=>2000,'medications'=>2000,'allergies'=>1000,'functionalLimitations'=>2000],
  'examination'=>['observation'=>2000,'palpation'=>2000,'rangeOfMotion'=>2000,'strength'=>2000,'functionalTests'=>2000,'markerType'=>30,'markerRegion'=>160,'markerSide'=>30,'markerNote'=>500],
  'diagnosis'=>['codeSystem'=>80,'code'=>80,'clinicalReasoning'=>2000],
  'recommendation'=>['activity'=>2000,'homeExercises'=>2000,'followUp'=>1000,'precautions'=>2000],
  'result'=>['testName'=>160,'resultSummary'=>2000,'unit'=>80,'referenceRange'=>160],
  'functional_scale'=>['instrument'=>160,'instrumentVersion'=>80,'score'=>32,'minimum'=>32,'maximum'=>32,'method'=>1000,'context'=>2000,'bergItems'=>27,'barthelItems'=>29,'tinettiItems'=>39,'nihssItems'=>29,'odiItems'=>19,'dashItems'=>59],
  'measurement'=>['metric'=>160,'value'=>32,'unit'=>40,'bodyRegion'=>160,'side'=>20,'method'=>1000,'surfacePoint'=>150,'painQuality'=>160,'radiationRegion'=>160,'radiationSide'=>20],
  'treatment'=>['procedure'=>2000,'bodyRegion'=>160,'response'=>2000],
 ];
 private static function trimText(string $value):string {return preg_replace('/^[\p{Z}\t\r\n]+|[\p{Z}\t\r\n]+$/u','',$value);}
 private static function details(string $kind,mixed $raw):array {
  if(!is_array($raw))throw new InvalidArgumentException('Invalid details');
  if($kind==='neurology')return NeurologicalExam::validate($raw);
  $allowed=self::DETAIL_FIELDS[$kind]??[];$out=[];
  foreach($raw as $key=>$value){
   if(!is_string($key)||!isset($allowed[$key])||!is_string($value)||!mb_check_encoding($value,'UTF-8')||mb_strlen($value,'UTF-8')>$allowed[$key]||preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/',$value))throw new InvalidArgumentException('Invalid detail');
   $value=self::trimText($value);if($value!=='')$out[$key]=$value;
  }
  if($kind==='diagnosis'&&(isset($out['code'])!==isset($out['codeSystem'])))throw new InvalidArgumentException('Code and code system must be provided together');
  if($kind==='examination' && array_intersect(['markerType','markerRegion','markerSide','markerNote'],array_keys($out))){
   if(!isset($out['markerRegion']) ||
      !in_array($out['markerType']??null,['Uraz','Blizna','Obrzęk','Punkt spustowy','Obszar terapii'],true) ||
      !in_array($out['markerSide']??null,['Lewa','Prawa','Obustronnie','Linia pośrodkowa','Nie dotyczy'],true)){
    throw new InvalidArgumentException('Incomplete body marker');
   }
  }
  if($kind==='measurement'){
   if(!isset($out['metric'],$out['value'],$out['unit'],$out['method'])||!preg_match('/^-?(?:0|[1-9][0-9]{0,8})(?:[.,][0-9]{1,6})?$/D',$out['value']))throw new InvalidArgumentException('Invalid measurement');
   if(strcasecmp($out['metric'],'NRS')===0&&!preg_match('/^(?:[0-9]|10)$/D',$out['value']))throw new InvalidArgumentException('Invalid NRS score');
   $metric=strtoupper($out['metric']);
   if(isset($out['surfacePoint'])){
    $pattern='/^v1:(FJ[0-9]{4}M?):[a-f0-9]{64}:[0-9]{1,9}:([0-9]{1,7}):([0-9]{1,7}):(-?[0-9]{1,3}):(-?[0-9]{1,2}):([0-9]{2,3})$/D';
    if(!preg_match($pattern,$out['surfacePoint'],$parts)||
       !str_starts_with($out['bodyRegion']??'', $parts[1].' · ')||
       (int)$parts[2]+(int)$parts[3]>1000000||abs((int)$parts[4])>180||
       abs((int)$parts[5])>90||(int)$parts[6]<50||(int)$parts[6]>300)
     throw new InvalidArgumentException('Invalid pain surface anchor');
   }
   if(isset($out['surfacePoint'])||isset($out['painQuality'])||isset($out['radiationRegion'])||isset($out['radiationSide'])){
    if(!(($metric==='NRS'&&$out['unit']==='pkt')||($metric==='VAS 100 MM'&&$out['unit']==='mm')))
     throw new InvalidArgumentException('Expected NRS or VAS pain measurement');
    if(!isset($out['bodyRegion'],$out['side'])||$out['side']==='not_applicable')
     throw new InvalidArgumentException('Missing pain origin');
    if(isset($out['radiationRegion'])||isset($out['radiationSide'])){
     if(!isset($out['radiationRegion'],$out['radiationSide'])||
        !in_array($out['radiationSide'],['left','right','bilateral','midline'],true))
      throw new InvalidArgumentException('Incomplete radiation target');
     if($out['radiationRegion']===$out['bodyRegion']&&$out['radiationSide']===$out['side'])
      throw new InvalidArgumentException('Radiation target matches origin');
    }
   }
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
   $preset=self::SCALE_PRESETS[$out['instrument']]??null;
   $dash=['DASH'=>[30,27],'QuickDASH'=>[11,10]][$out['instrument']]??null;
   if(isset($out['dashItems']) || ($dash!==null && $out['instrumentVersion']===$out['instrument'].' '.$dash[0])){
    if($dash===null || $out['instrumentVersion']!==$out['instrument'].' '.$dash[0] ||
       $out['method']!=='Wskaźnik ograniczeń i objawów'||$out['minimum']!=='0'||$out['maximum']!=='100'){
     throw new InvalidArgumentException('Invalid DASH configuration');
    }
    [$length,$minimum]=$dash;
    $items=explode(',',$out['dashItems']??'');
    $answers=array_diff($items,['X']);
    $count=count($answers);
    if(count($items)!==$length||$count<$minimum||array_diff($answers,['1','2','3','4','5'])){
     throw new InvalidArgumentException('Invalid DASH responses');
    }
    $expected=round((array_sum($answers)-$count)*2500/$count)/100;
    if((float)$out['score']!==(float)$expected)throw new InvalidArgumentException('Invalid DASH total');
   }
   if(isset($out['odiItems']) || ($out['instrument']==='ODI' && $out['instrumentVersion']==='ODI 2.0' && $out['method']==='ODI · suma punktów z ocenionych sekcji')){
    $raw=$out['odiItems']??'';
    $skipped=substr_count($raw,'X');
    if($out['instrument']!=='ODI'||$out['instrumentVersion']!=='ODI 2.0'||
       $out['method']!=='ODI · suma punktów z ocenionych sekcji'||
       !preg_match('/^[0-5X](?:,[0-5X]){9}$/D',$raw)||$skipped>1||
       $out['minimum']!=='0'||$out['maximum']!==($skipped===1?'45':'50')||
       (string)array_sum(array_diff(explode(',',$raw),['X']))!==$out['score']){
     throw new InvalidArgumentException('Invalid ODI assessment');
    }
   }
   if(isset($out['nihssItems'])){
    $limits=[3,2,2,2,3,3,4,4,4,4,2,2,3,2,2];
    $items=explode(',',$out['nihssItems']);
    if($out['instrument']!=='NIHSS'||$out['instrumentVersion']!=='NIHSS 0–42'||count($items)!==count($limits)){
     throw new InvalidArgumentException('Invalid NIHSS assessment');
    }
    foreach($items as $index=>$points){
     if(!preg_match('/^[0-4]$/D',$points)||(int)$points>$limits[$index]){
      throw new InvalidArgumentException('Invalid NIHSS item');
     }
    }
    if((string)array_sum($items)!==$out['score'])throw new InvalidArgumentException('Invalid NIHSS total');
   }
   if(isset($out['tinettiItems'])){
    $limits=[1,2,2,2,2,2,1,1,1,2, 1,1,1,1,1,1,1,2,2,1];
    $items=explode(',',$out['tinettiItems']);
    if($out['instrument']!=='Tinetti'||$out['instrumentVersion']!=='POMA 0–28'||count($items)!==count($limits)){
     throw new InvalidArgumentException('Invalid Tinetti assessment');
    }
    foreach($items as $index=>$points){
     if(!in_array($points,['0','1','2'],true)||(int)$points>$limits[$index]){
      throw new InvalidArgumentException('Invalid Tinetti item');
     }
    }
    if((string)array_sum($items)!==$out['score'])throw new InvalidArgumentException('Invalid Tinetti total');
   }
   if(isset($out['barthelItems'])){
    $limits=[10,5,5,10,10,10,10,15,15,10];
    $items=explode(',',$out['barthelItems']);
    if($out['instrument']!=='Barthel Index'||$out['instrumentVersion']!=='BI 0–100'||count($items)!==count($limits)){
     throw new InvalidArgumentException('Invalid Barthel assessment');
    }
    foreach($items as $index=>$points){
     if(!in_array($points,['0','5','10','15'],true)||(int)$points>$limits[$index]){
      throw new InvalidArgumentException('Invalid Barthel item');
     }
    }
    if((string)array_sum($items)!==$out['score'])throw new InvalidArgumentException('Invalid Barthel total');
   }
   if(isset($out['bergItems'])){
    if($out['instrument']!=='Berg Balance Scale'||$out['instrumentVersion']!=='BBS 14'||
       !preg_match('/^[0-4](?:,[0-4]){13}$/D',$out['bergItems'])||
       (string)array_sum(explode(',',$out['bergItems']))!==$out['score']){
     throw new InvalidArgumentException('Invalid Berg item scores or total');
    }
   }
   if($preset!==null && $out['instrumentVersion']===$preset['version']){
    if($out['minimum']!=='0'||$out['maximum']!==(string)$preset['max']||
       !preg_match('/^[0-9]+$/D',$out['score'])||(int)$out['score']%$preset['step']!==0){
     throw new InvalidArgumentException('Invalid score or bounds for scale preset');
    }
   }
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
