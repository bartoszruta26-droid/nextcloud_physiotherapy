<?php
declare(strict_types=1);
require __DIR__.'/../apps/nextcloud_patients/lib/Service/MeasurementHistory.php';
use OCA\NextcloudPatients\Service\MeasurementHistory as H;
$make=fn($id,$date,$sequence,$value,$unit='deg',$side='left')=>['id'=>$id,'kind'=>'measurement','eventDate'=>$date,'sequence'=>$sequence,'details'=>['metric'=>'Example','value'=>$value,'unit'=>$unit,'method'=>'Synthetic','side'=>$side]];
$r=H::summarize([$make('b','2024-03-01',2,'12.5'),$make('a','2024-02-01',1,'10'),$make('c','2024-03-02',3,'99'),['kind'=>'correction','corrects'=>'c'],$make('d','2024-03-03',5,'10','cm'),$make('e','2024-03-03',6,'11','deg','right')]);
if(!$r['complete']||$r['excluded']!==1||count($r['groups'])!==3)throw new RuntimeException('Unexpected history');
$left=array_values(array_filter($r['groups'],fn($g)=>$g['unit']==='deg'&&$g['side']==='left'))[0];
if(array_column($left['points'],'value')!==['10','12.5'])throw new RuntimeException('Invalid chronology');
if(H::summarize(array_fill(0,H::LIMIT+1,['kind'=>'visit']))['complete'])throw new RuntimeException('Unbounded history');
if(H::summarize([$make('f','2024-03-03',7,'NaN')])['excluded']!==1)throw new RuntimeException('Invalid measurement accepted');
$scale=fn($id,$seq,$score,$version='1',$maximum='10',$context='')=>['kind'=>'functional_scale','id'=>$id,'eventDate'=>'2024-01-01','sequence'=>$seq,'details'=>['instrument'=>'Synthetic','instrumentVersion'=>$version,'method'=>'Manual','score'=>$score,'minimum'=>'0','maximum'=>$maximum,'context'=>$context]];
$s=H::summarize([$scale('a',2,'4.5'),$scale('b',1,'3'),$scale('c',3,'9'),['kind'=>'correction','corrects'=>'c'],$scale('d',4,'6','2'),$scale('e',5,'11'),$scale('f',6,'6','1','20'),$scale('g',7,'6','1','10','other'),$make('m','2024-01-01',8,'5')]);
if(!$s['complete']||$s['excluded']!==2||count($s['groups'])!==5)throw new RuntimeException('Unexpected scale history');
$first=array_values(array_filter($s['groups'],fn($g)=>($g['kind']??null)==='functional_scale'&&$g['version']==='1'&&$g['maximum']==='10'&&$g['context']===''))[0];
if(array_column($first['points'],'value')!==['3','4.5'])throw new RuntimeException('Invalid scale chronology');
$stats=H::summarize([$make('a','2024-01-01',1,'10'),$make('b','2024-01-02',2,'20'),$make('c','2024-01-03',3,'30')])['groups'][0]['summary'];
if($stats['count']!==3||$stats['first']!=='10'||$stats['last']!=='30'||abs($stats['difference']-20)>1e-10||abs($stats['sampleSd']-10)>1e-10||abs($stats['mean']-20)>1e-10||abs($stats['median']-20)>1e-10)throw new RuntimeException('Invalid descriptive statistics');
$single=H::summarize([$make('a','2024-01-01',1,'-5')])['groups'][0]['summary'];
if($single['difference']!==null||$single['sampleSd']!==null||abs($single['mean']+5)>1e-10)throw new RuntimeException('Invalid singleton statistics');
$even=H::summarize([$make('a','2024-01-01',1,'10'),$make('b','2024-01-02',2,'15')])['groups'][0]['summary'];
if(abs($even['median']-12.5)>1e-10)throw new RuntimeException('Invalid even median');
echo "Measurement history tests OK\n";

 // Additional synthetic regression cases; no patient records or clinical interpretation.
 $check=static function(bool $ok,string $label):void{if(!$ok)throw new RuntimeException($label);};
 $check(H::summarize([])===['complete'=>true,'groups'=>[],'excluded'=>0],'empty input');
 $check(H::summarize(array_fill(0,H::LIMIT,['kind'=>'visit']))['complete'],'exact history limit');
 $check(!H::summarize(array_fill(0,H::LIMIT+1,['kind'=>'visit']))['complete'],'over history limit');
 $check(H::summarize((function(){yield ['kind'=>'visit'];})())['groups']===[],'iterable input');
 $check(H::summarize([['kind'=>'correction','corrects'=>'a'],$make('a','2024-01-01',1,'5')])['excluded']===1,'correction before source');
 $check(H::summarize([$make('a','2024-01-01',1,'5'),['kind'=>'correction','corrects'=>'missing']])['excluded']===0,'unrelated correction');
 $check(array_column(H::summarize([$make('b','2024-01-01',2,'8'),$make('a','2024-01-01',1,'2')])['groups'][0]['points'],'value')===['2','8'],'same-day sequence');
 $check(count(H::summarize([$make('a','2024-01-01',1,'5','deg','left'),$make('b','2024-01-01',2,'5','deg','right')])['groups'])===2,'side separation');
 $check(H::summarize([$make('a','2024-01-01',1,'1e2')])['excluded']===1,'reject exponent notation');
 $check(H::summarize([$make('a','2024-01-01',1,'0'),$make('b','2024-01-02',2,'0')])['groups'][0]['summary']['sampleSd']===0.0,'constant synthetic values');
 echo "Additional synthetic history regressions OK\n";

$fixture=['id'=>'fixture','kind'=>'measurement','eventDate'=>'2024-02-29','sequence'=>1,'details'=>['metric'=>'Example','unit'=>'deg','method'=>'Synthetic','value'=>'2']];
$badCases=[
 ['missing id',array_diff_key($fixture,['id'=>true])],
 ['array id',array_replace($fixture,['id'=>[]])],
 ['missing date',array_diff_key($fixture,['eventDate'=>true])],
 ['invalid calendar date',array_replace($fixture,['eventDate'=>'2023-02-29'])],
 ['noninteger sequence',array_replace($fixture,['sequence'=>'2'])],
 ['negative sequence',array_replace($fixture,['sequence'=>-1])],
 ['invalid optional field',array_replace($fixture,['details'=>$fixture['details']+['side'=>[]]])],
 ['malformed UTF-8 label',array_replace($fixture,['details'=>array_replace($fixture['details'],['metric'=>"\xFF"])])],
];
$passed=0;
foreach($badCases as [$name,$bad]){
 try{$r=H::summarize([$bad]);$ok=$r['complete']&&$r['excluded']===1&&$r['groups']===[];}catch(Throwable $error){$ok=false;}
 echo ($ok?'PASS ':'FAIL ').$name."\n";if($ok)$passed++;
}
foreach(['valid leap date'=>[$fixture], 'valid record amid invalid'=>[$badCases[3][1],$fixture]] as $name=>$rows){
 $r=H::summarize($rows);$ok=$r['complete']&&count($r['groups'])===1&&$r['groups'][0]['points'][0]['date']==='2024-02-29'&&$r['excluded']===count($rows)-1;
 echo ($ok?'PASS ':'FAIL ').$name."\n";if($ok)$passed++;
}
echo "$passed/10 history regressions\n";if($passed!==10)exit(1);

// A non-record item makes the history incomplete; never report partial statistics.
$validFixture=['id'=>'valid','kind'=>'measurement','eventDate'=>'2024-02-29','sequence'=>1,'details'=>['metric'=>'Example','unit'=>'deg','method'=>'Synthetic','value'=>'2']];
$incomplete=['complete'=>false,'groups'=>[],'excluded'=>0];
$recordCases=[
 ['null record',[null]],
 ['string record',['invalid']],
 ['numeric record',[123]],
 ['boolean record',[false]],
 ['object record',[(object)['kind'=>'visit']]],
 ['invalid after measurement',[$validFixture,null]],
 ['invalid before measurement',[null,$validFixture]],
 ['invalid within generator',(function()use($validFixture){yield $validFixture;yield 'invalid';})()],
];
$passed=0;
foreach($recordCases as [$name,$entries]){
 try{$ok=H::summarize($entries)===$incomplete;}catch(Throwable $error){$ok=false;}
 echo ($ok?'PASS ':'FAIL ').$name."\n";if($ok)$passed++;
}
$normal=H::summarize([$validFixture]);
$ok=$normal['complete']&&count($normal['groups'])===1&&$normal['groups'][0]['points'][0]['value']==='2';
echo ($ok?'PASS ':'FAIL ')."valid history\n";if($ok)$passed++;
$ok=H::summarize([['kind'=>'visit']])===['complete'=>true,'groups'=>[],'excluded'=>0];
echo ($ok?'PASS ':'FAIL ')."valid non-measurement record\n";if($ok)$passed++;
echo "$passed/10 record shape regressions\n";if($passed!==10)exit(1);

// Duplicate synthetic entries or sequence numbers must not inflate descriptive statistics.
$duplicateFixture=static fn($id,$seq,$value='2',$date='2024-02-29')=>['id'=>$id,'kind'=>'measurement','eventDate'=>$date,'sequence'=>$seq,'details'=>['metric'=>'Example','unit'=>'deg','method'=>'Synthetic','value'=>$value]];
$first=$duplicateFixture('a',1);
$second=$duplicateFixture('b',2,'3');
$scaleFixture=['id'=>'c','kind'=>'functional_scale','eventDate'=>'2024-02-29','sequence'=>1,'details'=>['instrument'=>'Synthetic','instrumentVersion'=>'1','method'=>'Fixture','score'=>'2','minimum'=>'0','maximum'=>'10']];
$incomplete=['complete'=>false,'groups'=>[],'excluded'=>0];
$cases=[
 ['identical duplicate',[$first,$first],$incomplete],
 ['same id different sequence',[$first,$duplicateFixture('a',2)],$incomplete],
 ['same id different date',[$first,$duplicateFixture('a',2,'3','2024-03-01')],$incomplete],
 ['same sequence different id',[$first,$duplicateFixture('b',1)],$incomplete],
 ['same sequence across measurement and scale',[$first,$scaleFixture],$incomplete],
 ['corrected duplicate',[$first,$first,['kind'=>'correction','corrects'=>'a']],$incomplete],
];
$passed=0;
foreach($cases as [$name,$entries,$expected]){
 try{$ok=H::summarize($entries)===$expected;}catch(Throwable $error){$ok=false;}
 echo ($ok?'PASS ':'FAIL ').$name."\n";if($ok)$passed++;
}
$cases=[
 ['unique observations',[$first,$second],2,0],
 ['equal values distinct observations',[$first,$duplicateFixture('b',2)],2,0],
 ['one corrected observation',[$first,$second,['kind'=>'correction','corrects'=>'a']],1,1],
 ['distinct scale and measurement',[$first,array_replace($scaleFixture,['sequence'=>3])],2,0],
];
foreach($cases as [$name,$entries,$expectedCount,$expectedExcluded]){
 $r=H::summarize($entries);$count=array_sum(array_map(fn($g)=>count($g['points']),$r['groups']));
 $ok=$r['complete']&&$count===$expectedCount&&$r['excluded']===$expectedExcluded;
 echo ($ok?'PASS ':'FAIL ').$name."\n";if($ok)$passed++;
}
echo "$passed/10 duplicate observation regressions\n";if($passed!==10)exit(1);

// Synthetic numerical stability checks, independent of clinical interpretation.
$precisionRows=[$make('p1','2024-01-01',1,'999999998'),$make('p2','2024-01-02',2,'999999999'),$make('p3','2024-01-03',3,'999999997')];
$precision=H::summarize($precisionRows)['groups'][0]['summary'];
$check($precision['count']===3,'precision count');
$check(abs($precision['mean']-999999998)<1e-6,'precision mean');
$check(abs($precision['sampleSd']-1)<1e-6,'precision deviation');
$check($precision['minimum']===999999997.0,'precision minimum');
$check($precision['maximum']===999999999.0,'precision maximum');
$check($precision['difference']===-1.0,'precision difference');
$check($precision['median']===999999998.0,'precision median');
$check(H::summarize(array_reverse($precisionRows))['groups'][0]['summary']===$precision,'precision input order');
echo "Synthetic measurement precision regressions OK\n";

// Distinct declared instruments and chronological order remain explicit.
$scalePrecision=H::summarize([$scale('sp3',3,'0.3'),$scale('sp1',1,'0.1'),$scale('sp2',2,'0.2')]);
$check($scalePrecision['complete']&&count($scalePrecision['groups'])===1,'decimal scale grouping');
$sp=$scalePrecision['groups'][0];
$check(array_column($sp['points'],'value')===['0.1','0.2','0.3'],'decimal scale order');
$check(abs($sp['summary']['mean']-0.2)<1e-12,'decimal scale mean');
$check(abs($sp['summary']['sampleSd']-0.1)<1e-12,'decimal scale deviation');
$check(abs($sp['summary']['difference']-0.2)<1e-12,'decimal scale difference');
echo "Synthetic decimal scale regressions OK\n";

 // Grouping must be independent of input order and preserve measurement dimensions.
 $dimensions=[];
 foreach(['left','right'] as $side){
  foreach(['deg','cm'] as $unit){
   $seq=count($dimensions)+1;
   $dimensions[]=$make('dimension'.$seq,'2024-01-01',$seq,'5',$unit,$side);
  }
 }
 $grouped=H::summarize($dimensions);
 $check($grouped['complete'],'dimension history complete');
 $check($grouped['excluded']===0,'dimension history exclusions');
 $check(count($grouped['groups'])===4,'dimension group count');
 $check($grouped===H::summarize(array_reverse($dimensions)),'deterministic group order');
 foreach($grouped['groups'] as $group){
  $check($group['summary']['count']===1,'dimension observation count');
  $check($group['summary']['sampleSd']===null,'dimension singleton deviation');
 }
 echo "Measurement dimension regressions OK\n";
$invalidLabel=$make('utf8-bad','2024-01-01',1,'10',"\xFF");
$validLabel=$make('utf8-ok','2024-01-01',2,'12','stopień');
$utf8=H::summarize([$invalidLabel,$validLabel]);
if(!$utf8['complete']||$utf8['excluded']!==1||count($utf8['groups'])!==1||$utf8['groups'][0]['unit']!=='stopień')throw new RuntimeException('Invalid UTF-8 label handling');
