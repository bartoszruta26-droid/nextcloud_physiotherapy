<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;
final class MeasurementHistory {
 public const LIMIT=1000;
 public static function summarize(iterable $entries):array {
  $measurements=[];$corrected=[];$count=0;
  foreach($entries as $e){
   if(++$count>self::LIMIT)return ['complete'=>false,'groups'=>[],'excluded'=>0];
   if(($e['kind']??null)==='correction'&&is_string($e['corrects']??null))$corrected[$e['corrects']]=true;
   elseif(($e['kind']??null)==='measurement')$measurements[]=$e;
  }
  $groups=[];$excluded=0;
  foreach($measurements as $e){
   if(isset($corrected[$e['id']])){++$excluded;continue;}
   $d=$e['details']??[];
   foreach(['metric','unit','method','value'] as $k)if(!is_string($d[$k]??null)||$d[$k]===''){++$excluded;continue 2;}
   if(!preg_match('/^-?(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,6})?$/D',$d['value'])){++$excluded;continue;}
   $labels=['metric'=>$d['metric'],'unit'=>$d['unit'],'method'=>$d['method'],'bodyRegion'=>$d['bodyRegion']??'','side'=>$d['side']??''];
   $key=json_encode($labels,JSON_THROW_ON_ERROR);
   if(!isset($groups[$key]))$groups[$key]=$labels+['points'=>[]];
   $groups[$key]['points'][]=['date'=>$e['eventDate'],'value'=>$d['value'],'sequence'=>$e['sequence']];
  }
  foreach($groups as &$g)usort($g['points'],fn($a,$b)=>strcmp($a['date'],$b['date'])?:($a['sequence']<=>$b['sequence']));
  unset($g);
  ksort($groups,SORT_STRING);
  return ['complete'=>true,'groups'=>array_values($groups),'excluded'=>$excluded];
 }
}
