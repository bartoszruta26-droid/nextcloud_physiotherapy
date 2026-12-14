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
echo "Medical entry validation OK\n";
