<?php
declare(strict_types=1);
require __DIR__.'/../apps/nextcloud_patients/lib/Service/PatientData.php';
use OCA\NextcloudPatients\Service\PatientData;
$ok=PatientData::validate(['givenName'=>' Test ','familyName'=>'Example','birthDate'=>'2000-02-29','email'=>'test@example.invalid','owner'=>'foreign']);
if($ok['givenName']!=='Test'||isset($ok['owner']))throw new RuntimeException('Unexpected value');
foreach([['givenName'=>'','familyName'=>'X'],['givenName'=>"\xFF",'familyName'=>'X'],['givenName'=>'X','familyName'=>'Y','birthDate'=>'0000-01-01'],['givenName'=>'X','familyName'=>'Y','birthDate'=>'2020-02-30'],['givenName'=>'X','familyName'=>'Y','email'=>'invalid']] as $bad){
 try{PatientData::validate($bad);}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Bad value accepted');
}
// Synthetic fixtures: optional fields, calendar boundaries and text limits.
$base=['givenName'=>'Próba','familyName'=>'Przykładowa'];
$minimal=PatientData::validate($base);
if($minimal['birthDate']!==''||$minimal['phone']!==''||$minimal['email']!=='')throw new RuntimeException('Unexpected optional fields');
$unicode=PatientData::validate(array_replace($base,['givenName'=>str_repeat('ą',100)]));
if($unicode['givenName']!==str_repeat('ą',100))throw new RuntimeException('Unicode lost');
$leap=PatientData::validate(array_replace($base,['birthDate'=>'2000-02-29']));
if($leap['birthDate']!=='2000-02-29')throw new RuntimeException('Valid leap date rejected');
foreach([
 ['givenName'=>str_repeat('ą',101)],['familyName'=>str_repeat('a',101)],
 ['phone'=>str_repeat('1',41)],['birthDate'=>'1900-02-29'],
 ['birthDate'=>'2000-2-29'],['birthDate'=>'9999-12-31'],
 ['familyName'=>"Example\nTest"],['phone'=>"123\x00"],['email'=>123],
 ['givenName'=>[]],['familyName'=>'   ']
] as $patch){
 try{PatientData::validate(array_replace($base,$patch));}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid fixture accepted');
}
echo "Patient data validation OK\n";