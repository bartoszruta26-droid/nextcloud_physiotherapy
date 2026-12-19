<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;
use InvalidArgumentException;
final class TherapySessionData {
 public static function validate(array $input,array $plan,int $revision):array {
  if($revision<1||($input['revision']??null)!==$revision)throw new InvalidArgumentException('Plan revision mismatch');
  $status=$input['status']??null;
  if(!in_array($status,['completed','interrupted'],true))throw new InvalidArgumentException('Invalid session status');
  $items=$input['items']??null;
  if(!is_array($items)||!array_is_list($items)||count($items)>count($plan['items']))throw new InvalidArgumentException('Invalid session items');
  $seen=[];$out=[];
  foreach($items as $item){
   if(!is_array($item))throw new InvalidArgumentException('Invalid item');
   $i=$item['index']??null;
   if(!is_int($i)||!isset($plan['items'][$i])||isset($seen[$i]))throw new InvalidArgumentException('Invalid exercise index');
   $seen[$i]=true;$expected=$plan['items'][$i];
   if(($item['exerciseId']??null)!==$expected['exerciseId'])throw new InvalidArgumentException('Exercise mismatch');
   $done=$item['completed']??null;
   if(!is_bool($done))throw new InvalidArgumentException('Invalid completion');
   $row=['index'=>$i,'exerciseId'=>$expected['exerciseId'],'completed'=>$done];
   foreach(['repetitions'=>100000,'durationSeconds'=>86400,'difficulty'=>10] as $key=>$max){
    $v=$item[$key]??null;
    if($v!==null&&(!is_int($v)||$v<0||$v>$max))throw new InvalidArgumentException('Invalid '.$key);
    $row[$key]=$v;
   }
   $out[]=$row;
  }
  if($status==='completed'&&(count($out)!==count($plan['items'])||in_array(false,array_column($out,'completed'),true)))throw new InvalidArgumentException('Incomplete session');
  $result=['revision'=>$revision,'status'=>$status,'items'=>$out,'plannedCount'=>count($plan['items']),'comment'=>PlanData::text($input['comment']??'',2000)];
  foreach(['painBefore','painAfter'] as $key){
   $v=$input[$key]??null;
   if($v!==null&&(!is_int($v)||$v<0||$v>10))throw new InvalidArgumentException('Invalid pain score');
   $result[$key]=$v;
  }
  return $result;
 }
 public static function summarize(iterable $sessions):array {
  $out=['sessions'=>0,'completed'=>0,'interrupted'=>0,'exercisesCompleted'=>0,'exercisesPlanned'=>0,'pairedPainCount'=>0,'meanPainChange'=>null];$pain=0;
  foreach($sessions as $s){
   $out['sessions']++;$out[$s['status']]++;
   $out['exercisesPlanned']+=$s['plannedCount'];
   foreach($s['items'] as $item)if($item['completed'])$out['exercisesCompleted']++;
   if($s['painBefore']!==null&&$s['painAfter']!==null){$pain+=$s['painAfter']-$s['painBefore'];$out['pairedPainCount']++;}
  }
  if($out['pairedPainCount'])$out['meanPainChange']=$pain/$out['pairedPainCount'];
  $out['exerciseCompletionRate']=$out['exercisesPlanned']?$out['exercisesCompleted']/$out['exercisesPlanned']:null;
  return $out;
 }
}
