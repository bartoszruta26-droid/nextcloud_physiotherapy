<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;

final class BodyTimeline {
 private const SIDES=['Lewa'=>'left','Prawa'=>'right','Obustronnie'=>'bilateral','Linia pośrodkowa'=>'midline','Nie dotyczy'=>'not_applicable'];

 public static function summarize(iterable $entries):array {
  $events=[];$corrected=[];$n=0;$series=[];
  foreach($entries as $entry){
   if(++$n>MeasurementHistory::LIMIT)return ['complete'=>false,'days'=>[]];
   if($entry['kind']==='correction'){
    $corrected[$entry['corrects']]=true;
    continue;
   }
   $d=$entry['details']??[];
   if($entry['kind']==='examination'&&isset($d['markerType'],$d['markerRegion'],$d['markerSide'])){
    $point=['type'=>$d['markerType'],'region'=>$d['markerRegion'],'side'=>self::SIDES[$d['markerSide']]??'not_applicable'];
   }elseif($entry['kind']==='measurement'&&isset($d['bodyRegion'],$d['side'],$d['metric'],$d['unit'],$d['value'])){
    $metric=strtoupper($d['metric']);
    if($metric==='NRS'&&$d['unit']==='pkt')$type='NRS';
    elseif($metric==='VAS 100 MM'&&$d['unit']==='mm')$type='VAS';
    else continue;
    $point=['type'=>$type,'region'=>$d['bodyRegion'],'side'=>$d['side'],'value'=>$d['value'],'unit'=>$d['unit']];
    // Identifiers apply only to this response. Never send free-text methods to the comparison panel.
    if(isset($d['method'])&&trim($d['method'])!==''){
     $key=json_encode([$type,$d['unit'],$d['bodyRegion'],$d['side'],$d['method']],JSON_THROW_ON_ERROR);
     $series[$key]??=count($series)+1;
     $point['series']=$series[$key];
    }
    if(isset($point['series'],$d['surfacePoint']))$point['surfacePoint']=$d['surfacePoint'];
    if(isset($d['painQuality']))$point['quality']=$d['painQuality'];
    if(isset($d['radiationRegion'],$d['radiationSide'])){
     $point['target']=['region'=>$d['radiationRegion'],'side'=>$d['radiationSide']];
    }
   }else continue;
   $events[$entry['id']]=[$entry['eventDate'],$point+['sequence'=>$entry['sequence']]];
  }
  $days=[];
  foreach(array_diff_key($events,$corrected) as [$date,$point])$days[$date][]=$point;
  ksort($days,SORT_STRING);
  return ['complete'=>true,'days'=>$days];
 }
}
