<?php
declare(strict_types=1);
require __DIR__.'/../apps/nextcloud_patients/lib/Service/PatientData.php';
use OCA\NextcloudPatients\Service\PatientData;
$ok=PatientData::validate(['givenName'=>' Test ','familyName'=>'Example','birthDate'=>'2000-02-29','email'=>'test@example.invalid','owner'=>'foreign']);
if($ok['givenName']!=='Test'||isset($ok['owner']))throw new RuntimeException('Unexpected value');
foreach([['givenName'=>'','familyName'=>'X'],['givenName'=>"\xFF",'familyName'=>'X'],['givenName'=>'X','familyName'=>'Y','birthDate'=>'0000-01-01'],['givenName'=>'X','familyName'=>'Y','birthDate'=>'2020-02-30'],['givenName'=>'X','familyName'=>'Y','email'=>'invalid']] as $bad){
 try{PatientData::validate($bad);}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Bad value accepted');
}
echo "Patient data validation OK\n";