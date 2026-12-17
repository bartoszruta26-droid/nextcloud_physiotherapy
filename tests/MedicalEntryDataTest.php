<?php
declare(strict_types=1);
require __DIR__.'/../apps/nextcloud_patients/lib/Service/MedicalEntryData.php';
use OCA\NextcloudPatients\Service\MedicalEntryData;
$base=['kind'=>'visit','eventDate'=>'2024-02-29','body'=>" Test\nentry "];
$r=MedicalEntryData::validate($base+['author'=>'forged']);
if($r['body']!=="Test\nentry"||isset($r['author'])||$r['corrects']!==null)throw new RuntimeException('Invalid validated entry');
$target=str_repeat('a',32);
$r=MedicalEntryData::validate(array_replace($base,['kind'=>'correction','corrects'=>$target]));
if($r['corrects']!==$target)throw new RuntimeException('Missing target');
foreach([['kind'=>'invalid'],['eventDate'=>'2023-02-29'],['eventDate'=>'2999-01-01'],['body'=>' '],['body'=>"\xFF"],['kind'=>'correction'],['corrects'=>$target],['body'=>str_repeat('a',8001)]] as $bad){
 try{MedicalEntryData::validate(array_replace($base,$bad));}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid entry accepted');
}
foreach(['history','examination','diagnosis','recommendation','result'] as $kind){
 $r=MedicalEntryData::validate(array_replace($base,['kind'=>$kind,'createdBy'=>'forged']));
 if($r['kind']!==$kind||isset($r['createdBy']))throw new RuntimeException('Invalid clinical entry type or injected author');
}
$structured=MedicalEntryData::validate(array_replace($base,['kind'=>'history','details'=>['chiefComplaint'=>' Test ','allergies'=>'','medications'=>'Synthetic']]));
if($structured['details']!==['chiefComplaint'=>'Test','medications'=>'Synthetic'])throw new RuntimeException('Invalid structured history');
foreach([
 ['kind'=>'history','details'=>['unknown'=>'x']],
 ['kind'=>'history','details'=>['chiefComplaint'=>str_repeat('a',1001)]],
 ['kind'=>'history','details'=>['allergies'=>['invalid']]],
 ['kind'=>'history','details'=>['allergies'=>"\x00"]],
 ['kind'=>'diagnosis','details'=>['code'=>'X']],
 ['kind'=>'visit','details'=>['medications'=>'x']],
 ['details'=>'x']
] as $bad){try{MedicalEntryData::validate(array_replace($base,$bad));}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid details accepted');}
$diagnosis=MedicalEntryData::validate(array_replace($base,['kind'=>'diagnosis','details'=>['codeSystem'=>'Example','code'=>'X1']]));
if($diagnosis['details']['code']!=='X1')throw new RuntimeException('Missing manual code');
$measurement=['kind'=>'measurement','details'=>['metric'=>'Zakres ruchu','value'=>'42,5','unit'=>'deg','side'=>'left','method'=>'Przykład syntetyczny']];
$m=MedicalEntryData::validate(array_replace($base,$measurement));
if($m['details']['value']!=='42.5'||$m['details']['side']!=='left')throw new RuntimeException('Invalid measurement normalization');
foreach([['value'=>'NaN'],['value'=>'1e3'],['value'=>'9999999999'],['unit'=>''],['method'=>''],['side'=>'unknown'],['value'=>['1']]] as $bad){
 try{MedicalEntryData::validate(array_replace($base,['kind'=>'measurement','details'=>array_replace($measurement['details'],$bad)]));}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid measurement accepted');
}
$scale=['kind'=>'functional_scale','details'=>['instrument'=>'Synthetic instrument','instrumentVersion'=>'1','score'=>'4,5','minimum'=>'0','maximum'=>'10','method'=>'Manual test']];
$r=MedicalEntryData::validate(array_replace($base,$scale));
if($r['details']['score']!=='4.5'||$r['details']['instrumentVersion']!=='1')throw new RuntimeException('Invalid scale normalization');
foreach([['score'=>'11'],['score'=>'-1'],['score'=>'NaN'],['minimum'=>'10'],['maximum'=>'0'],['instrumentVersion'=>''],['method'=>''],['score'=>'1e2'],['score'=>['5']]] as $bad){
 try{MedicalEntryData::validate(array_replace($base,['kind'=>'functional_scale','details'=>array_replace($scale['details'],$bad)]));}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid functional scale accepted');
}
echo "Medical entry validation OK\n";

$base=['kind'=>'visit','eventDate'=>'2024-02-29','body'=>'Próba'];
$measurement=['metric'=>'Próba','value'=>'1,5','unit'=>'deg','method'=>'Próba'];
$scale=['instrument'=>'Próba','instrumentVersion'=>'1','score'=>'2','minimum'=>'0','maximum'=>'4','method'=>'Próba'];
$cases=[
 ['blank body NBSP',['body'=>"\u{00A0}"],null],
 ['blank body mixed',['body'=>" \u{2003}\n"],null],
 ['blank unit',['kind'=>'measurement','details'=>array_replace($measurement,['unit'=>"\u{202F}"])],null],
 ['blank method',['kind'=>'measurement','details'=>array_replace($measurement,['method'=>"\u{00A0}"])],null],
 ['blank instrument',['kind'=>'functional_scale','details'=>array_replace($scale,['instrument'=>"\u{2003}"])],null],
 ['trim body',['body'=>"\u{00A0}Próba\u{2003}"],['body'=>'Próba']],
 ['omit blank optional',['kind'=>'history','details'=>['allergies'=>"\u{00A0}"]],['details'=>[]]],
 ['trim required numeric',['kind'=>'measurement','details'=>array_replace($measurement,['value'=>"\u{00A0}1,5\u{202F}"])],['details'=>array_replace($measurement,['value'=>'1.5'])]],
 ['preserve interior whitespace',['body'=>"Próba\nDruga\u{00A0}próba"],['body'=>"Próba\nDruga\u{00A0}próba"]],
 ['still reject control',['body'=>"Próba\x00"],null],
];
$pass=0;
foreach($cases as [$name,$patch,$expected]){
 try{$r=MedicalEntryData::validate(array_replace($base,$patch));$ok=$expected!==null&&array_intersect_key($r,$expected)===$expected;}
 catch(InvalidArgumentException $e){$ok=$expected===null;}
 echo ($ok?'PASS ':'FAIL ').$name."\n";if($ok)$pass++;
}
echo "$pass/10\n";if($pass!==10)exit(1);

$encodingBefore=mb_internal_encoding();
try{
 mb_internal_encoding('ISO-8859-1');
 $body=str_repeat('ą',8000);
 $r=MedicalEntryData::validate(array_replace($base,['body'=>$body]));
 if($r['body']!==$body)throw new RuntimeException('Unexpected body');
 $detail=str_repeat('🟢',1000);
 $r=MedicalEntryData::validate(array_replace($base,['kind'=>'history','details'=>['allergies'=>$detail]]));
 if($r['details']['allergies']!==$detail)throw new RuntimeException('Unexpected detail');
 foreach([['body'=>$body.'a'],['kind'=>'history','details'=>['allergies'=>$detail.'a']]] as $patch){
  $rejected=false;
  try{MedicalEntryData::validate(array_replace($base,$patch));}catch(InvalidArgumentException $e){$rejected=true;}
  if(!$rejected)throw new RuntimeException('Invalid Unicode boundary');
 }
}finally{mb_internal_encoding($encodingBefore);}
echo "Medical UTF-8 encoding regression OK\n";

// Synthetic decimal syntax and declared scale bounds; not clinical scoring.
foreach(['0','-0','999999999.999999','-999999999,999999','0.000001'] as $value){
 $r=MedicalEntryData::validate(array_replace($base,['kind'=>'measurement','details'=>array_replace($measurement,['value'=>$value])]));
 if($r['details']['value']!==str_replace(',','.',$value))throw new RuntimeException('Valid measurement decimal altered');
}
foreach(['01','+1','1.','0.0000001','1000000000','1,2.3','1e-6'] as $value){
 try{MedicalEntryData::validate(array_replace($base,['kind'=>'measurement','details'=>array_replace($measurement,['value'=>$value])]));}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid measurement decimal accepted');
}
foreach(['0','4'] as $score){
 $r=MedicalEntryData::validate(array_replace($base,['kind'=>'functional_scale','details'=>array_replace($scale,['score'=>$score])]));
 if($r['details']['score']!==$score)throw new RuntimeException('Inclusive scale endpoint altered');
}
echo "Synthetic decimal syntax and scale endpoint regressions OK\n";

require __DIR__.'/patient-functional-measurements.php';
require __DIR__.'/patient-scale-presets.php';
