<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

/** Aggregates already authorized, normalized sessions; no clinical inference. */
final class TherapySessionReport {
 public static function summarize(array $sessions):array {
  $completed=0;$interrupted=0;$exercises=0;$reps=0;$painDelta=0;$pairs=0;$difficulty=0;$ratings=0;
  foreach($sessions as $session){
   if($session['status']==='completed')$completed++;else $interrupted++;
   foreach($session['results'] as $row){
    if($row['completed'])$exercises++;
    $reps+=$row['repetitions']??0;
    if($row['painBefore']!==null && $row['painAfter']!==null){$painDelta+=$row['painAfter']-$row['painBefore'];$pairs++;}
    if($row['difficulty']!==null){$difficulty+=$row['difficulty'];$ratings++;}
   }
  }
  $total=$completed+$interrupted;
  return ['sessions'=>$total,'completed'=>$completed,'interrupted'=>$interrupted,
   'completionRate'=>$total?round($completed/$total,4):null,
   'completedExercises'=>$exercises,'repetitions'=>$reps,
   'meanPainChange'=>$pairs?round($painDelta/$pairs,2):null,'painPairs'=>$pairs,
   'meanDifficulty'=>$ratings?round($difficulty/$ratings,2):null,'difficultyRatings'=>$ratings];
 }
}
