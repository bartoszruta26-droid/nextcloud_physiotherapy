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

foreach(["\u{00A0}","\u{2003}","\u{202F}"," \t\u{00A0} "] as $blank)rejected(array_replace($base,['title'=>$blank]));
check(ExerciseData::validate(array_replace($base,['title'=>"\u{2003}Próba\u{00A0}"]))['title']==='Próba');
check(ExerciseData::validate(array_replace($base,['description'=>"A\u{00A0}B"]))['description']==="A\u{00A0}B");
echo "Exercise Unicode whitespace regressions OK\n";

// Check exact numeric limits and preserve integer-only dosage semantics.
foreach(['sets'=>100,'repetitions'=>1000,'durationSeconds'=>86400,'restSeconds'=>3600] as $field=>$limit){
 foreach([0,1,$limit] as $value)check(ExerciseData::validate(array_replace($base,[$field=>$value]))[$field]===$value);
 foreach([-1,$limit+1,(string)$limit,1.0,true,[]] as $value)rejected(array_replace($base,[$field=>$value]));
}
foreach(['beginner','intermediate','advanced'] as $difficulty)check(ExerciseData::validate(array_replace($base,['difficulty'=>$difficulty]))['difficulty']===$difficulty);
foreach(['', 'expert', 1, []] as $difficulty)rejected(array_replace($base,['difficulty'=>$difficulty]));
echo "Exercise dosage and difficulty boundaries OK\n";

foreach(['title','description','instructions','precautions','equipment','bodyRegion','mediaReference'] as $field){
 foreach(["A\x00B","A\x1BB","A\x7FB"] as $bad)rejected(array_replace($base,[$field=>$bad]));
}
check(ExerciseData::validate(array_replace($base,['instructions'=>"A\nB\tC"]))['instructions']==="A\nB\tC");
echo "Exercise control character regressions OK\n";

// #317 1A-01: every persisted text field has an explicit Unicode boundary.
foreach (['title'=>160,'description'=>12000,'instructions'=>16000,'precautions'=>6000,'equipment'=>1000,'bodyRegion'=>160,'mediaReference'=>1000] as $field=>$limit) {
 $value=str_repeat('ą',$limit);
 check(ExerciseData::validate(array_replace($base,[$field=>$value]))[$field]===$value);
 rejected(array_replace($base,[$field=>$value.'ą']));
 foreach ([true,42,[],new stdClass()] as $invalid) rejected(array_replace($base,[$field=>$invalid]));
}
echo "Exercise text field boundaries OK\n";

 // Independent atlas must retain legacy categories and accept the extended taxonomy.
require __DIR__.'/../apps/nextcloud_exercise_atlas/lib/Service/ExerciseData.php';
$atlasClass=\OCA\NextcloudExerciseAtlas\Service\ExerciseData::class;
foreach (['gymnastics','fitness','rehabilitation','mobility','strength','stretching','balance','coordination','breathing','endurance','stabilization','functional'] as $category) {
 check($atlasClass::validate(['title'=>'Test','category'=>$category])['category']===$category);
}
foreach (['', 'unknown', 1, [], true] as $category) {
 $rejected=false;
 try {$atlasClass::validate(['title'=>'Test','category'=>$category]);} catch (InvalidArgumentException $e) {$rejected=true;}
 check($rejected);
}
echo "Independent atlas category regressions OK\n";

// Catalogue filtering preserves authorized input records and supports Unicode.
$catalogue=[['title'=>'Ćwiczenie barku','category'=>'mobility','equipment'=>'Taśma'],['title'=>'Przysiad','category'=>'strength','instructions'=>'Powolny ruch']];
check($atlasClass::filter($catalogue,'','')===$catalogue);
check($atlasClass::filter($catalogue,'ćWICZENIE','')===[$catalogue[0]]);
check($atlasClass::filter($catalogue,'taśma','mobility')===[$catalogue[0]]);
check($atlasClass::filter($catalogue,'powolny','strength')===[$catalogue[1]]);
check($atlasClass::filter($catalogue,'taśma','strength')===[]);
check($atlasClass::filter($catalogue,'missing','')===[]);
check($atlasClass::filter($catalogue,'','unknown')===$catalogue);
check($atlasClass::filter([],'','')===[]);
echo "Independent atlas filtering regressions OK\n";

require __DIR__.'/../apps/nextcloud_anatomy_atlas/lib/Service/AnatomyCatalogue.php';
$anatomy=\OCA\NextcloudAnatomyAtlas\Service\AnatomyCatalogue::class;
check($anatomy::filter('')===$anatomy::groups());
check(array_keys($anatomy::filter('','Joints'))===['Joints']);
check($anatomy::filter('','unknown')===[]);
check(isset($anatomy::filter('humeri','Joints')['Joints']['Shoulder joint']));
check($anatomy::filter('humeri','Urinary system')===[]);
check($anatomy::find('shoulder-joint')['latin']==='Articulatio humeri');
check($anatomy::find('unknown')===null);
check(count($anatomy::records())===array_sum(array_map('count',$anatomy::groups())));
echo "Anatomy catalogue regressions OK\n";

check(isset($anatomy::filter('łopatka')['Skeletal system']['Scapula']));
check(isset($anatomy::filter('LOPATKA')['Skeletal system']['Scapula']));
check(isset($anatomy::filter('uklad nerwowy')['Nervous system']['Brain']));
check($anatomy::find('scapula')['polish']==='Łopatka');
check($anatomy::filter('łopatka','Joints')===[]);
foreach ($anatomy::groups() as $group=>$entries) {
 check(isset($anatomy::polishLabels()[$group]));
 foreach ($entries as $name=>$latin) check(isset($anatomy::polishLabels()[$name]));
}

check(isset($anatomy::filter('shoulder blade')['Skeletal system']['Scapula']));
check(isset($anatomy::filter('sciegno achillesa')['Connective structures']['Achilles tendon']));
check(in_array('kneecap',$anatomy::find('patella')['synonyms'],true));
check($anatomy::find('not-a-structure')===null);

// Anatomy references are optional, bounded local identifiers, not patient data.
$exercise=['title'=>'Test','category'=>'strength'];
check($atlasClass::validate($exercise)['primaryMuscles']===[]);
check($atlasClass::validate($exercise)['secondaryMuscles']===[]);
check($atlasClass::validate($exercise+['primaryMuscles'=>['deltoid']])['primaryMuscles']===['deltoid']);
check($atlasClass::validate($exercise+['secondaryMuscles'=>['triceps-brachii']])['secondaryMuscles']===['triceps-brachii']);
check($atlasClass::validate($exercise+['primaryMuscles'=>['deltoid','deltoid']])['primaryMuscles']===['deltoid']);
foreach (['primaryMuscles','secondaryMuscles'] as $field) {
 foreach (['deltoid', [42], [''], ['../deltoid'], ['UPPER'], array_fill(0,33,'deltoid'), ['x'=> 'deltoid']] as $invalid) {
  $failed=false;
  try {$atlasClass::validate($exercise+[$field=>$invalid]);} catch (InvalidArgumentException $e) {$failed=true;}
  check($failed);
 }
}
check($atlasClass::validate($exercise+['primaryMuscles'=>['deltoid'],'secondaryMuscles'=>['deltoid','triceps-brachii']])['secondaryMuscles']===['triceps-brachii']);

$muscleCatalogue=[['title'=>'Curl','category'=>'strength','primaryMuscles'=>['biceps-brachii'],'secondaryMuscles'=>['brachialis']],['title'=>'Squat','category'=>'strength','primaryMuscles'=>['quadriceps']],['title'=>'Legacy','category'=>'mobility']];
check($atlasClass::muscleOptions($muscleCatalogue)===['biceps-brachii','brachialis','quadriceps']);
check($atlasClass::filter($muscleCatalogue,'','','biceps-brachii')===[$muscleCatalogue[0]]);
check($atlasClass::filter($muscleCatalogue,'','','brachialis')===[$muscleCatalogue[0]]);
check($atlasClass::filter($muscleCatalogue,'Squat','strength','brachialis')===[]);
check($atlasClass::filter($muscleCatalogue,'','','unknown')===[]);
check($atlasClass::filter($muscleCatalogue,'','','')===$muscleCatalogue);
check($atlasClass::muscleOptions([])===[]);

$searchDetails=[['title'=>'Example','category'=>'strength','precautions'=>'Ostrożnie','primaryMuscles'=>['biceps-brachii'],'secondaryMuscles'=>['brachialis']]];
check($atlasClass::filter($searchDetails,'OSTROŻNIE','')===$searchDetails);
check($atlasClass::filter($searchDetails,'biceps-brachii','')===$searchDetails);
check($atlasClass::filter($searchDetails,'brachialis','')===$searchDetails);
check($atlasClass::filter($searchDetails,'brachialis','mobility')===[]);

$levels=[['title'=>'A','category'=>'strength','difficulty'=>'beginner'],['title'=>'B','category'=>'strength','difficulty'=>'advanced']];
check($atlasClass::filter($levels,'','','','advanced')===[$levels[1]]);
check($atlasClass::filter($levels,'A','strength','','advanced')===[]);
check($atlasClass::filter($levels,'','','','')===$levels);

$gear=[['title'=>'A','category'=>'strength','equipment'=>'Taśma','difficulty'=>'beginner'],['title'=>'B','category'=>'mobility','equipment'=>'Mata']];
check($atlasClass::filter($gear,'','','','','TAŚMA')===[$gear[0]]);
check($atlasClass::filter($gear,'','mobility','','','taśma')===[]);
check($atlasClass::filter($gear,'','','','','')===$gear);
check($atlasClass::filter($gear,'','','','','missing')===[]);

// Optional pagination preserves legacy responses and bounds explicit pages.
$pages=array_map(static fn(int $i): array=>['id'=>$i],range(1,250));
check($atlasClass::page($pages)===$pages);
check($atlasClass::page($pages,0,2)===array_slice($pages,0,2));
check($atlasClass::page($pages,2,2)===array_slice($pages,2,2));
check($atlasClass::page($pages,-1,2)===array_slice($pages,0,2));
check(count($atlasClass::page($pages,0,500))===200);
check($atlasClass::page($pages,250,10)===[]);
check($atlasClass::page([],0,10)===[]);
check($atlasClass::page($pages,249,0)===[['id'=>250]]);

// Explicit catalogue ordering preserves the default and uses stable ties.
$ordered=[['id'=>'b','title'=>'Zebra','difficulty'=>'advanced'],['id'=>'c','title'=>'alpha','difficulty'=>'beginner'],['id'=>'a','title'=>'Alpha','difficulty'=>'intermediate']];
check($atlasClass::order($ordered,'')===$ordered);
check($atlasClass::order($ordered,'unknown')===$ordered);
check(array_column($atlasClass::order($ordered,'title'),'id')===['a','c','b']);
check(array_column($atlasClass::order($ordered,'-title'),'id')===['b','a','c']);
check(array_column($atlasClass::order($ordered,'difficulty'),'id')===['c','a','b']);
check(array_column($atlasClass::order($ordered,'-difficulty'),'id')===['b','a','c']);
check($atlasClass::order([],'title')===[]);

// Page metadata is calculated after filtering, before slicing.
check($atlasClass::pageInfo(0,0,20)===['total'=>0,'offset'=>0,'limit'=>20,'previous'=>null,'next'=>null]);
check($atlasClass::pageInfo(45,0,20)===['total'=>45,'offset'=>0,'limit'=>20,'previous'=>null,'next'=>20]);
check($atlasClass::pageInfo(45,20,20)===['total'=>45,'offset'=>20,'limit'=>20,'previous'=>0,'next'=>40]);
check($atlasClass::pageInfo(45,999,20)===['total'=>45,'offset'=>40,'limit'=>20,'previous'=>20,'next'=>null]);
check($atlasClass::pageInfo(45,-1,0)===['total'=>45,'offset'=>0,'limit'=>20,'previous'=>null,'next'=>20]);
check($atlasClass::pageInfo(450,0,500)['limit']===200);

// The diagram selector accepts only the four bundled educational assets.
require_once __DIR__.'/../apps/nextcloud_exercise_atlas/lib/Service/MuscleDiagram.php';
$diagramClass=\OCA\NextcloudExerciseAtlas\Service\MuscleDiagram::class;
foreach (['male','female'] as $sex) foreach (['front','back'] as $view) {
 check($diagramClass::selection($sex,$view)===['sex'=>$sex,'view'=>$view,'file'=>$sex.'-'.$view.'.svg']);
 check(is_file(__DIR__.'/../apps/nextcloud_exercise_atlas/img/'.$sex.'-'.$view.'.svg'));
}
check($diagramClass::selection('../other','unknown')===['sex'=>'male','view'=>'front','file'=>'male-front.svg']);
check($diagramClass::selection('female','unknown')===['sex'=>'female','view'=>'front','file'=>'female-front.svg']);

// Exact group mappings must not equate broad regions with individual muscles.
check($diagramClass::catalogueId('BICEPS')==='biceps-brachii');
check($diagramClass::catalogueId('TRICEPS')==='triceps-brachii');
check($diagramClass::catalogueId('TRAPEZIUS')==='trapezius');
check($diagramClass::catalogueId('CORE')===null);
check($diagramClass::catalogueId('GLUTES')===null);
check($diagramClass::catalogueId('UNKNOWN')===null);

// Surface identifiers retain the same non-lateral catalogue identity.
foreach (['LEFT','RIGHT'] as $side) {
 check($diagramClass::catalogueId('BICEPS_'.$side)==='biceps-brachii');
 check($diagramClass::catalogueId('TRICEPS_'.$side)==='triceps-brachii');
 check($diagramClass::catalogueId('TRAPEZIUS_'.$side)==='trapezius');
 check($diagramClass::catalogueId('CORE_'.$side)===null);
}
check($diagramClass::catalogueId('BICEPS_LEFT_RIGHT')===null);
check($diagramClass::catalogueId('BICEPS_UNKNOWN')===null);

// Accessible diagram controls use only explicit catalogue mappings.
check($diagramClass::filterOptions()===['biceps-brachii'=>'Biceps brachii','latissimus-dorsi'=>'Latissimus dorsi','trapezius'=>'Trapezius','triceps-brachii'=>'Triceps brachii']);

// Every exposed diagram filter must resolve to an individual anatomical muscle.
require_once __DIR__.'/../apps/nextcloud_anatomy_atlas/lib/Service/AnatomyCatalogue.php';
foreach ($diagramClass::filterOptions() as $id=>$label) {
 $record=\OCA\NextcloudAnatomyAtlas\Service\AnatomyCatalogue::find($id);
 check($record!==null && $record['group']==='Muscular system' && $record['name']===$label);
}

// Bundled diagrams expose only validated geometry and explicit catalogue IDs.
foreach (['male','female'] as $sex) foreach (['front','back'] as $view) {
 $paths=$diagramClass::paths($sex,$view);
 check(count($paths)>20);
 check(count(array_filter($paths,static fn(array $p): bool => $p['catalogueId']!==null))>0);
 foreach ($paths as $p) {
  check(preg_match('/^[Mm][0-9A-Za-z.,+\\s-]+$/D',$p['d'])===1);
  check($p['catalogueId']===null || isset($diagramClass::filterOptions()[$p['catalogueId']]));
 }
}
check($diagramClass::paths('../other','unknown')===$diagramClass::paths('male','front'));

// Count each visible exercise once per muscle, even when both lists overlap.
check($atlasClass::muscleCounts([])===[]);
check($atlasClass::muscleCounts([
 ['primaryMuscles'=>['biceps-brachii','biceps-brachii'],'secondaryMuscles'=>['biceps-brachii','triceps-brachii']],
 ['secondaryMuscles'=>['biceps-brachii']],
 [],
])===['biceps-brachii'=>2,'triceps-brachii'=>1]);

// Counts for alternative muscles retain non-muscle filters and ignore the selected muscle.
check($atlasClass::muscleCounts($atlasClass::filter($muscleCatalogue,'','strength'))===['biceps-brachii'=>1,'brachialis'=>1,'quadriceps'=>1]);
check($atlasClass::muscleCounts($atlasClass::filter($gear,'','','','','missing'))===[]);

check($diagramClass::catalogueId('LATS')==='latissimus-dorsi');
check($diagramClass::catalogueId('LATS_LEFT')==='latissimus-dorsi');
check($diagramClass::catalogueId('LATS_RIGHT')==='latissimus-dorsi');
foreach (['CHEST','RHOMBOIDS','HAMSTRINGS','QUADS','CALVES'] as $group) check($diagramClass::catalogueId($group)===null);

// Matching across both roles, with duplicate IDs counting only once.
$multiRows=[
 ['primaryMuscles'=>['biceps-femoris'],'secondaryMuscles'=>['sartorius']],
 ['primaryMuscles'=>['sartorius'],'secondaryMuscles'=>['sartorius']],
 ['primaryMuscles'=>['soleus']],
];
$requested=['sartorius','biceps-femoris'];
check($atlasClass::filterMuscles($multiRows,$requested,'any')===array_slice($multiRows,0,2));
check($atlasClass::filterMuscles($multiRows,$requested,'all')===[$multiRows[0]]);
check($atlasClass::filterMuscles($multiRows,[],'all')===$multiRows);
check($atlasClass::filterMuscles($multiRows,['sartorius','sartorius'],'all')===array_slice($multiRows,0,2));
check($atlasClass::filterMuscles($multiRows,['missing'],'any')===[]);

foreach([ExerciseData::class,$atlasClass] as $validator){
 $input=['title'=>'Test','category'=>'fitness'];
 check($validator::validate($input)['structures']===[]);
 check($validator::validate($input+['structures'=>['knee-left','achilles-right','knee-left']])['structures']===['knee-left','achilles-right']);
 foreach([['invalid'],['knee-left',1],'achilles-left',array_fill(0,33,'hip-left')] as $bad){
  try {$validator::validate($input+['structures'=>$bad]);}catch(InvalidArgumentException $expected){continue;}
  throw new RuntimeException('Invalid structure accepted');
 }
}

require __DIR__.'/exercise-structure-coverage.php';

require __DIR__.'/atlas-relocation.php';
