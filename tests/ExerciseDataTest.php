<?php
declare(strict_types=1);
require __DIR__.'/../lib/Service/ExerciseData.php';
use OCA\NextcloudPhysiotherapy\Service\ExerciseData;
function check(bool $ok): void {if (!$ok) throw new RuntimeException('Assertion failed');}
function rejected(array $data): void {try {ExerciseData::validate($data);} catch (InvalidArgumentException $e) {return;} throw new RuntimeException('Invalid input accepted');}
check(ExerciseData::validate(['title'=>' Test ','category'=>'rehabilitation'])['title']==='Test');
check(ExerciseData::validate(['title'=>'Test','category'=>'fitness'])['sets']===0);
rejected(['title'=>'','category'=>'fitness']);
rejected(['title'=>'Test','category'=>'invalid']);
rejected(['title'=>'Test','category'=>'fitness','sets'=>-1]);
rejected(['title'=>'Test','category'=>'fitness','sets'=>'1']);
rejected(['title'=>str_repeat('a',161),'category'=>'fitness']);
check(!isset(ExerciseData::validate(['title'=>'Test','category'=>'fitness','owner'=>'foreign'])['owner']));
$base=['title'=>'Próba','category'=>'fitness'];
foreach (['title','description','instructions','precautions','equipment','bodyRegion','mediaReference'] as $field) {
 rejected(array_replace($base,[$field=>"\xC3\x28"]));
}
check(ExerciseData::validate(array_replace($base,['title'=>str_repeat('ą',160)]))['title']===str_repeat('ą',160));
rejected(array_replace($base,['title'=>str_repeat('ą',161)]));
check(ExerciseData::validate(array_replace($base,['description'=>'  Ćwiczenie  ']))['description']==='Ćwiczenie');
echo "ExerciseData validation OK\n";