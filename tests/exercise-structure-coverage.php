<?php
declare(strict_types=1);
use OCA\NextcloudExerciseAtlas\Service\ExerciseData;
require_once __DIR__.'/../apps/nextcloud_exercise_atlas/lib/Service/ExerciseData.php';
(static function(): void {
 [$a,$b]=array_keys(ExerciseData::STRUCTURES);
 $rows=[
  ['structures'=>[$a,$a,$b],'primaryMuscles'=>['one','one']],
  ['structures'=>[$b],'secondaryMuscles'=>['one']],
  [],
 ];
 $report=ExerciseData::anatomyCoverage($rows);
 if (ExerciseData::filterStructures($rows,[$a,$b,$a],'all')!==[$rows[0]]
  || ExerciseData::filterStructures($rows,[$a,$b],'any')!==array_slice($rows,0,2)
  || ExerciseData::filterStructures($rows,[[],null,'invalid'],'all')!==$rows
  || $report['counts'][$a]!==1 || $report['counts'][$b]!==2
  || $report['unlinked']!==1 || $report['noPrimary']!==2
  || $report['primary']!==['one'=>1] || $report['secondary']!==['one'=>1]) {
  throw new RuntimeException('Unexpected anatomy coverage');
 }
})();
