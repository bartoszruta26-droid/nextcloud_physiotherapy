<?php
declare(strict_types=1);
require __DIR__.'/../lib/Service/PlanData.php';
use OCA\NextcloudPhysiotherapy\Service\PlanData;
$catalogue=[['id'=>'a','title'=>'Test','instructions'=>'Original','sets'=>2]];
$plan=['title'=>' Plan ','items'=>[['exerciseId'=>'a','sets'=>3,'title'=>'Forged']]];
$r=PlanData::validate($plan,$catalogue);
if($r['title']!=='Plan'||$r['items'][0]['title']!=='Test'||$r['items'][0]['sets']!==3)throw new RuntimeException('Invalid snapshot');
foreach ([['title'=>'','items'=>[]],['title'=>'X','items'=>[['exerciseId'=>'foreign']]],['title'=>'X','items'=>[['exerciseId'=>'a','sets'=>-1]]]] as $bad){
 try{PlanData::validate($bad,$catalogue);}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid plan accepted');
}
$saved=$r['items'];
$edit=PlanData::validate(['title'=>'Edited','items'=>[['exerciseId'=>'a','sourceIndex'=>0,'sets'=>4,'title'=>'Forged']]],[],$saved);
if($edit['items'][0]['title']!=='Test'||$edit['items'][0]['instructions']!=='Original'||$edit['items'][0]['sets']!==4)throw new RuntimeException('Lost snapshot');
foreach([['exerciseId'=>'a','sourceIndex'=>1],['exerciseId'=>'foreign','sourceIndex'=>0],['exerciseId'=>'a','sourceIndex'=>'0']] as $bad){
 try{PlanData::validate(['title'=>'X','items'=>[$bad]],$catalogue,$saved);}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid snapshot reference');
}
$portable=['format'=>'nextcloud-physiotherapy-plan','version'=>1,'plan'=>['title'=>'Imported','items'=>[array_replace($r['items'][0],['exerciseId'=>str_repeat('a',32)])]]];
$imported=PlanData::importSnapshot($portable);
if($imported['items'][0]['instructions']!=='Original')throw new RuntimeException('Lost import snapshot');
foreach([['version'=>2],['owner'=>'other'],['plan'=>['title'=>'X','items'=>[]]],['plan'=>['title'=>'X','items'=>[array_replace($portable['plan']['items'][0],['sets'=>-1])]]],['plan'=>['title'=>'X','items'=>[array_replace($portable['plan']['items'][0],['patientId'=>'test'])]]]] as $bad){
 try{PlanData::importSnapshot(array_replace($portable,$bad));}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid portable plan accepted');
}
// Synthetic independent snapshots; changing the catalogue cannot alter saved text.
$catalogue2=[['id'=>'a','title'=>'A','instructions'=>'Old A'],['id'=>'b','title'=>'B','instructions'=>'Old B']];
$initial=PlanData::validate(['title'=>'Synthetic','items'=>[['exerciseId'=>'a'],['exerciseId'=>'b'],['exerciseId'=>'a']]],$catalogue2);
$reordered=PlanData::validate(['title'=>'Reordered','items'=>[
 ['exerciseId'=>'b','sourceIndex'=>1],['exerciseId'=>'a','sourceIndex'=>2],['exerciseId'=>'a','sourceIndex'=>0]
]], [['id'=>'a','title'=>'Changed A'],['id'=>'b','title'=>'Changed B']],$initial['items']);
if(array_column($reordered['items'],'title')!==['B','A','A'])throw new RuntimeException('Unexpected reordered titles');
if(array_column($reordered['items'],'instructions')!==['Old B','Old A','Old A'])throw new RuntimeException('Unexpected reordered instructions');
$full=PlanData::validate(['title'=>'Limit','items'=>array_fill(0,100,['exerciseId'=>'a'])],$catalogue2);
if(count($full['items'])!==100)throw new RuntimeException('Unexpected item count');
foreach([
 ['title'=>'Limit','items'=>array_fill(0,101,['exerciseId'=>'a'])],
 ['title'=>'Not a list','items'=>[2=>['exerciseId'=>'a']]],
 ['title'=>"\xC3\x28",'items'=>[['exerciseId'=>'a']]],
 ['title'=>str_repeat('ą',161),'items'=>[['exerciseId'=>'a']]],
 ['title'=>'Bad notes','items'=>[['exerciseId'=>'a','notes'=>str_repeat('a',2001)]]],
 ['title'=>'Bad section','items'=>[['exerciseId'=>'a','section'=>str_repeat('a',101)]]],
 ['title'=>'Bad snapshot','items'=>[['exerciseId'=>'b','sourceIndex'=>0]]],
 ['title'=>'Bad source index','items'=>[['exerciseId'=>'a','sourceIndex'=>-1]]]
] as $bad){
 try{PlanData::validate($bad,$catalogue2,$initial['items']);}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid regression fixture accepted');
}
echo "Plan validation OK\n";

$fixtureCatalogue=[['id'=>'a','title'=>'A']];
$fixturePlan=['title'=>'Plan','items'=>[['exerciseId'=>'a']]];
$fixturePortable=['format'=>'nextcloud-physiotherapy-plan','version'=>1,'plan'=>['title'=>'Plan','items'=>[['exerciseId'=>str_repeat('a',32),'title'=>'A']]]];
$cases=[
 ['blank NBSP title',function()use($fixturePlan,$fixtureCatalogue){PlanData::validate(array_replace($fixturePlan,['title'=>"\u{00A0}"]),$fixtureCatalogue);},null],
 ['blank em-space title',function()use($fixturePlan,$fixtureCatalogue){PlanData::validate(array_replace($fixturePlan,['title'=>"\u{2003}"]),$fixtureCatalogue);},null],
 ['mixed blank title',function()use($fixturePlan,$fixtureCatalogue){PlanData::validate(array_replace($fixturePlan,['title'=>"\t\u{00A0} \n\u{202F}"]),$fixtureCatalogue);},null],
 ['trim title',fn()=>PlanData::text("\u{00A0}\tPlan\n\u{202F}",160),'Plan'],
 ['blank description',fn()=>PlanData::validate(array_replace($fixturePlan,['description'=>"\u{2003}"]),$fixtureCatalogue)['description'],''],
 ['blank section',fn()=>PlanData::validate(array_replace($fixturePlan,['items'=>[['exerciseId'=>'a','section'=>"\u{202F}"]]]),$fixtureCatalogue)['items'][0]['section'],''],
 ['blank imported exercise title',function()use($fixturePortable){$p=$fixturePortable;$p['plan']['items'][0]['title']="\u{00A0}";PlanData::importSnapshot($p);},null],
 ['preserve internal separators',fn()=>PlanData::text("A\u{00A0}B\nC",160),"A\u{00A0}B\nC"],
 ['preserve ASCII trim',fn()=>PlanData::text("\t A\r\n",160),'A'],
 ['raw length limit',fn()=>PlanData::text(str_repeat('ą',161),160),null],
];
$passed=0;
foreach($cases as [$name,$check,$expected]){
 try{$result=$check();$ok=$expected!==null&&$result===$expected;}catch(InvalidArgumentException $e){$ok=$expected===null;}
 echo ($ok?'PASS ':'FAIL ').$name."\n";if($ok)$passed++;
}
echo "$passed/10 plan text regressions\n";if($passed!==10)exit(1);

$encodingBefore=mb_internal_encoding();
try{
 mb_internal_encoding('ISO-8859-1');
 $value=str_repeat('ą',80).str_repeat('🟢',80);
 if(\OCA\NextcloudPhysiotherapy\Service\PlanData::text($value,160)!==$value)throw new RuntimeException('Unicode text changed');
 $rejected=false;
 try{\OCA\NextcloudPhysiotherapy\Service\PlanData::text($value.'a',160);}catch(InvalidArgumentException $e){$rejected=true;}
 if(!$rejected)throw new RuntimeException('Unicode limit exceeded');
}finally{mb_internal_encoding($encodingBefore);}
echo "Plan UTF-8 encoding regression OK\n";

 // Two saved occurrences of one exercise may hold different historical text.
 $historical=[
  ['exerciseId'=>'a','title'=>'Earlier','instructions'=>'First instructions','sets'=>2],
  ['exerciseId'=>'a','title'=>'Later','instructions'=>'Second instructions','sets'=>5]
 ];
 $edited=PlanData::validate(['title'=>'Reordered history','items'=>[
  ['exerciseId'=>'a','sourceIndex'=>1,'notes'=>'Second'],
  ['exerciseId'=>'a','sourceIndex'=>0,'notes'=>'First'],
  ['exerciseId'=>'a','sets'=>7]
 ]],[['id'=>'a','title'=>'Current','instructions'=>'Current instructions']],$historical);
 if(array_column($edited['items'],'title')!==['Later','Earlier','Current'])throw new RuntimeException('Historical occurrence lost');
 if(array_column($edited['items'],'instructions')!==['Second instructions','First instructions','Current instructions'])throw new RuntimeException('Historical text lost');
 if(array_column($edited['items'],'sets')!==[5,2,7])throw new RuntimeException('Historical defaults lost');
 if(array_column($edited['items'],'notes')!==['Second','First',''])throw new RuntimeException('Occurrence notes lost');
 if($historical[0]['title']!=='Earlier'||$historical[1]['title']!=='Later')throw new RuntimeException('Source snapshots modified');
 echo "Distinct historical occurrence regressions OK\n";

// Synthetic aggregate size limits are measured after JSON serialization.
$largeCatalogue=[['id'=>'a','title'=>'Fixture','instructions'=>str_repeat('a',16000)]];
$bounded=PlanData::validate(['title'=>'Fixture','items'=>array_fill(0,20,['exerciseId'=>'a'])],$largeCatalogue);
if(count($bounded['items'])!==20)throw new RuntimeException('Bounded plan rejected');
$oversize=false;
try{PlanData::validate(['title'=>'Fixture','items'=>array_fill(0,100,['exerciseId'=>'a'])],$largeCatalogue);}catch(InvalidArgumentException $e){$oversize=true;}
if(!$oversize)throw new RuntimeException('Oversized aggregate plan accepted');
$portable=['format'=>'nextcloud-physiotherapy-plan','version'=>1,'plan'=>array_replace($bounded,['items'=>array_map(fn($i)=>array_replace($i,['exerciseId'=>str_repeat('a',32)]),$bounded['items'])])];
$roundtrip=PlanData::importSnapshot($portable);
if(count($roundtrip['items'])!==20)throw new RuntimeException('Bounded snapshot rejected');
$portable['plan']['items']=array_fill(0,100,$roundtrip['items'][0]);
$oversize=false;
try{PlanData::importSnapshot($portable);}catch(InvalidArgumentException $e){$oversize=true;}
if(!$oversize)throw new RuntimeException('Oversized portable aggregate accepted');
echo "Aggregate plan size regressions OK\n";

// Validate the same dosage bounds in authoring and portable snapshots.
foreach(['sets'=>100,'repetitions'=>1000,'durationSeconds'=>86400,'restSeconds'=>3600] as $field=>$limit){
 foreach([0,$limit] as $value){
  $r=PlanData::validate(['title'=>'Fixture','items'=>[['exerciseId'=>'a',$field=>$value]]],$fixtureCatalogue);
  if($r['items'][0][$field]!==$value)throw new RuntimeException('Valid authoring dose altered');
  $p=$fixturePortable;$p['plan']['items'][0][$field]=$value;
  if(PlanData::importSnapshot($p)['items'][0][$field]!==$value)throw new RuntimeException('Valid imported dose altered');
 }
 foreach([-1,$limit+1,(string)$limit,1.0,true,[]] as $value){
  $p=$fixturePortable;$p['plan']['items'][0][$field]=$value;
  foreach([fn()=>PlanData::validate(['title'=>'Fixture','items'=>[['exerciseId'=>'a',$field=>$value]]],$fixtureCatalogue),fn()=>PlanData::importSnapshot($p)] as $attempt){
   try{$attempt();}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid dose accepted');
  }
 }
}
echo "Plan authoring and portable dosage boundary checks OK\n";

 // A portable snapshot must preserve the authored plan through JSON transport.
 $id=str_repeat('b',32);
 $authored=PlanData::validate(['title'=>'Próba','description'=>'Opis','items'=>[
  ['exerciseId'=>$id,'section'=>'Rozgrzewka','notes'=>'Notatka','sets'=>3,'restSeconds'=>20],
  ['exerciseId'=>$id,'section'=>'Zakończenie','repetitions'=>8]
 ]],[['id'=>$id,'title'=>'Ćwiczenie','instructions'=>'Instrukcja','precautions'=>'Uwaga','equipment'=>'Mata']]);
 $document=['format'=>'nextcloud-physiotherapy-plan','version'=>1,'plan'=>$authored];
 $decoded=json_decode(json_encode($document,JSON_THROW_ON_ERROR),true,512,JSON_THROW_ON_ERROR);
 $restored=PlanData::importSnapshot($decoded);
 if($restored!=$authored)throw new RuntimeException('Portable plan changed during transport');
 if(array_column($restored['items'],'section')!==['Rozgrzewka','Zakończenie'])throw new RuntimeException('Section order changed');
 if(array_column($restored['items'],'sets')!==[3,0])throw new RuntimeException('Dose changed');
 echo "Portable plan round-trip regressions OK\n";
foreach(['sets','repetitions','durationSeconds','restSeconds'] as $field){
 $p=$fixturePortable;$p['plan']['items'][0][$field]=null;
 foreach([fn()=>PlanData::validate(['title'=>'Fixture','items'=>[['exerciseId'=>'a',$field=>null]]],$fixtureCatalogue),fn()=>PlanData::importSnapshot($p)] as $attempt){
  try{$attempt();}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Null dosage accepted');
 }
}
echo "Explicit null dosage regressions OK\n";

require __DIR__.'/../lib/Service/PlanAtlas.php';
use OCA\NextcloudPhysiotherapy\Service\PlanAtlas;
$raw=str_repeat('a',32);
$own=['id'=>$raw,'title'=>'Atlas','editable'=>true,'sets'=>4,'instructions'=>'Original'];
$rows=PlanAtlas::references([$own,['editable'=>false]+$own,['editable'=>1]+$own,['id'=>'bad']+$own]);
if(count($rows)!==1 || $rows[0]['id']===$raw || PlanAtlas::references([$own])!==$rows)throw new RuntimeException('Atlas ownership or identity');
$input=['title'=>'Atlas','items'=>[['exerciseId'=>$rows[0]['id'],'instructions'=>'Fake']]];
$snapshot=PlanData::validate($input,array_merge([['id'=>$raw,'title'=>'Local']],$rows));
if($snapshot['items'][0]['instructions']!=='Original'||$snapshot['items'][0]['sets']!==4)throw new RuntimeException('Invalid atlas snapshot');
try {
 PlanData::validate($input,[]);
 throw new RuntimeException('Missing atlas source accepted');
} catch(InvalidArgumentException $expected) {}
$input['items'][0]['sourceIndex']=0;
if(PlanData::validate($input,[],$snapshot['items'])!==$snapshot)throw new RuntimeException('Lost atlas snapshot');
