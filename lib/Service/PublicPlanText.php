<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

use InvalidArgumentException;

/** Formats only the already validated, minimized review snapshot. */
final class PublicPlanText {
 public static function format(array $plan):string {
  if(!is_string($plan['title']??null)||trim($plan['title'])===''||!is_array($plan['items']??null)||!array_is_list($plan['items'])||count($plan['items'])<1||count($plan['items'])>100)throw new InvalidArgumentException('Invalid handout');
  $lf=static fn(string $text):string=>str_replace(["\r\n","\r"],"\n",$text);
  $lines=[$lf($plan['title'])];
  $fields=['section'=>'Sekcja','instructions'=>'Instrukcja','precautions'=>'Środki ostrożności','equipment'=>'Sprzęt'];
  $doses=['sets'=>['Serie',100],'repetitions'=>['Powtórzenia',1000],'durationSeconds'=>['Czas (s)',86400],'restSeconds'=>['Przerwa (s)',3600]];
  foreach($plan['items'] as $index=>$item){
   if(!is_array($item)||!is_string($item['title']??null)||trim($item['title'])==='')throw new InvalidArgumentException('Invalid handout item');
   $lines[]='';$lines[]=($index+1).'. '.$lf($item['title']);
   foreach($fields as $key=>$label){
    if(!is_string($item[$key]??null))throw new InvalidArgumentException('Invalid handout text');
    if(trim($item[$key])!=='')$lines[]=$label.': '.$lf($item[$key]);
   }
   foreach($doses as $key=>[$label,$max]){
    $value=$item[$key]??null;
    if(!is_int($value)||$value<0||$value>$max)throw new InvalidArgumentException('Invalid handout parameter');
    $lines[]=$label.': '.$value;
   }
  }
  return implode("\n",$lines)."\n";
 }
}
