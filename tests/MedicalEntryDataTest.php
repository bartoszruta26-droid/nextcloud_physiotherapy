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
echo "Medical entry validation OK\n";
