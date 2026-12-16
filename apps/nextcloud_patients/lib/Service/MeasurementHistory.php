<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;
final class MeasurementHistory {
 public const LIMIT=1000;
 private static function describe(array $points):array {
  $values=array_map(fn($p)=>(float)$p['value'],$points);$n=count($values);
  $mean=0.0;$m2=0.0;
  foreach($values as $i=>$v){$delta=$v-$mean;$mean+=$delta/($i+1);$m2+=$delta*($v-$mean);}
  $sorted=$values;sort($sorted,SORT_NUMERIC);$middle=intdiv($n,2);
  return ['count'=>$n,'first'=>$points[0]['value'],'last'=>$points[$n-1]['value'],'difference'=>$n>1?$values[$n-1]-$values[0]:null,'minimum'=>$sorted[0],'maximum'=>$sorted[$n-1],'mean'=>$mean,'median'=>$n%2?$sorted[$middle]:($sorted[$middle-1]+$sorted[$middle])/2,'sampleSd'=>$n>1?sqrt(max(0.0,$m2/($n-1))):null];
 }
 public static function summarize(iterable $entries):array {
  $measurements=[];$corrected=[];$count=0;
  foreach($entries as $e){
   if(++$count>self::LIMIT||!is_array($e))return ['complete'=>false,'groups'=>[],'excluded'=>0];
   if(($e['kind']??null)==='correction'&&is_string($e['corrects']??null))$corrected[$e['corrects']]=true;
   elseif(in_array($e['kind']??null,['measurement','functional_scale'],true))$measurements[]=$e;
  }
  $groups=[];$excluded=0;$seenIds=[];$seenSequences=[];
  foreach($measurements as $e){
   $id=$e['id']??null;$date=$e['eventDate']??null;$sequence=$e['sequence']??null;
   if(!is_string($id)||$id===''||!is_string($date)||!preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/D',$date)||!checkdate((int)substr($date,5,2),(int)substr($date,8,2),(int)substr($date,0,4))||!is_int($sequence)||$sequence<0){++$excluded;continue;}
   if(isset($seenIds[$id])||isset($seenSequences[$sequence]))return ['complete'=>false,'groups'=>[],'excluded'=>0];
   $seenIds[$id]=true;$seenSequences[$sequence]=true;
   if(isset($corrected[$id])){++$excluded;continue;}
   $d=$e['details']??[];
   if(!is_array($d)){++$excluded;continue;}
   if(($e['kind']??null)==='functional_scale'){
    foreach(['instrument','instrumentVersion','method','score','minimum','maximum'] as $k)if(!is_string($d[$k]??null)||$d[$k]===''){++$excluded;continue 2;}
    foreach(['score','minimum','maximum'] as $k)if(!preg_match('/^-?(?:0|[1-9][0-9]{0,5})(?:\.[0-9]{1,6})?$/D',$d[$k])){++$excluded;continue 2;}
    if((float)$d['minimum']>=(float)$d['maximum']||(float)$d['score']<(float)$d['minimum']||(float)$d['score']>(float)$d['maximum']){++$excluded;continue;}
    $labels=['kind'=>'functional_scale','metric'=>$d['instrument'],'version'=>$d['instrumentVersion'],'unit'=>'pkt','method'=>$d['method'],'minimum'=>$d['minimum'],'maximum'=>$d['maximum'],'context'=>$d['context']??''];
    $value=$d['score'];
   }else{
   foreach(['metric','unit','method','value'] as $k)if(!is_string($d[$k]??null)||$d[$k]===''){++$excluded;continue 2;}
   if(!preg_match('/^-?(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,6})?$/D',$d['value'])){++$excluded;continue;}
   $labels=['metric'=>$d['metric'],'unit'=>$d['unit'],'method'=>$d['method'],'bodyRegion'=>$d['bodyRegion']??'','side'=>$d['side']??''];
   $value=$d['value'];
   }
   foreach($labels as $label)if(!is_string($label)||!preg_match('//u',$label)){++$excluded;continue 2;}
   try{$key=json_encode($labels,JSON_THROW_ON_ERROR);}catch(\JsonException $error){++$excluded;continue;}
   if(!isset($groups[$key]))$groups[$key]=$labels+['points'=>[]];
   $groups[$key]['points'][]=['date'=>$e['eventDate'],'value'=>$value,'sequence'=>$e['sequence']];
  }
  foreach($groups as &$g){
   usort($g['points'],fn($a,$b)=>strcmp($a['date'],$b['date'])?:($a['sequence']<=>$b['sequence']));
   $g['summary']=self::describe($g['points']);
  }
  unset($g);
  ksort($groups,SORT_STRING);
  return ['complete'=>true,'groups'=>array_values($groups),'excluded'=>$excluded];
 }
}
