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
echo "ExerciseData validation OK\n";