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

// Synthetic names: trim Unicode separators at boundaries, preserve interior.
$cases=[
 ['nonbreaking blank given name',['givenName'=>"\u{00A0}"],null],
 ['em space blank family name',['familyName'=>"\u{2003}"],null],
 ['narrow nonbreaking blank',['givenName'=>"\u{202F}"],null],
 ['mixed blank separators',['familyName'=>" \u{00A0}\u{2003} "],null],
 ['trim Unicode given name',['givenName'=>"\u{00A0}Próba\u{202F}"],['givenName'=>'Próba']],
 ['trim Unicode family name',['familyName'=>"\u{2003}Przykładowa "],['familyName'=>'Przykładowa']],
 ['preserve internal spaces',['givenName'=>"Próba\u{00A0}Druga"],['givenName'=>"Próba\u{00A0}Druga"]],
 ['preserve diacritics',['familyName'=>'Żółć'],['familyName'=>'Żółć']],
 ['ordinary trim',['givenName'=>' Próba '],['givenName'=>'Próba']],
 ['control characters still rejected',['givenName'=>"Próba\n"],null],
];
foreach($cases as [$name,$patch,$expected]){
 try{$r=PatientData::validate(array_replace($base,$patch));$ok=$expected!==null&&array_intersect_key($r,$expected)===$expected;}
 catch(InvalidArgumentException $e){$ok=$expected===null;}
 if(!$ok)throw new RuntimeException('Failed synthetic name case: '.$name);
}
echo "10 Unicode name regressions OK\n";

$base=['givenName'=>'Próba','familyName'=>'Przykładowa'];
$cases=[
 ['blank phone',['phone'=>"\u{00A0}"],['phone'=>'']],
 ['blank email',['email'=>"\u{2003}"],['email'=>'']],
 ['blank birth date',['birthDate'=>"\u{202F}"],['birthDate'=>'']],
 ['trim phone',['phone'=>"\u{00A0}+48 000000000\u{202F}"],['phone'=>'+48 000000000']],
 ['trim email',['email'=>"\u{2003}test@example.invalid\u{00A0}"],['email'=>'test@example.invalid']],
 ['preserve internal phone separator',['phone'=>"000\u{00A0}000"],['phone'=>"000\u{00A0}000"]],
 ['invalid email remains rejected',['email'=>'not-an-address'],null],
 ['control character remains rejected',['phone'=>"123\n"],null],
 ['raw length limit remains enforced',['phone'=>str_repeat('1',41)],null],
 ['valid date unchanged',['birthDate'=>'2000-02-29'],['birthDate'=>'2000-02-29']],
];
$passed=0;
foreach($cases as [$name,$patch,$expected]){
 try{$r=PatientData::validate(array_replace($base,$patch));$ok=$expected!==null&&array_intersect_key($r,$expected)===$expected;}
 catch(InvalidArgumentException $e){$ok=$expected===null;}
 echo ($ok?'PASS ':'FAIL ').$name."\n";if($ok)$passed++;
}
echo "$passed/10 optional field regressions\n";if($passed!==10)exit(1);

 // The host PHP configuration may set a different mbstring internal encoding.
 $previousEncoding=mb_internal_encoding();
 try{
  mb_internal_encoding('ISO-8859-1');
  $name=str_repeat('ą',50).str_repeat('🟢',50);
  $r=PatientData::validate(array_replace($base,['givenName'=>$name]));
  if($r['givenName']!==$name)throw new RuntimeException('UTF-8 boundary altered');
  try{PatientData::validate(array_replace($base,['givenName'=>$name.'x']));}
  catch(InvalidArgumentException $e){$rejected=true;}
  if(empty($rejected))throw new RuntimeException('UTF-8 overflow accepted');
 }finally{mb_internal_encoding($previousEncoding);}
 echo "Explicit UTF-8 length regression OK\n";


 // Synthetic Unicode and schema boundaries; no patient records.
 $mixed=str_repeat('ą',50).str_repeat('🟢',50);
 $r=PatientData::validate(array_replace($base,['givenName'=>$mixed,'owner'=>'fixture','revision'=>8,'medical'=>['fixture']]));
 if($r['givenName']!==$mixed||array_keys($r)!==['givenName','familyName','birthDate','phone','email','preferredName','preferredLanguage','preferredContact'])throw new RuntimeException('Unexpected schema or Unicode alteration');
 foreach([['givenName'=>$mixed.'x'],['familyName'=>str_repeat('🟢',101)],['phone'=>str_repeat('1',40).' '],['email'=>"a\x7Fb@example.invalid"]] as $patch){
  try{PatientData::validate(array_replace($base,$patch));}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid boundary accepted');
 }
 $r=PatientData::validate(array_replace($base,['phone'=>str_repeat('1',40)]));
 if($r['phone']!==str_repeat('1',40))throw new RuntimeException('Valid phone boundary rejected');
 echo "Synthetic schema and mixed Unicode boundaries OK\n";

 // Missing optional fields remain valid; explicit null is not a string.
 foreach(['givenName','familyName','birthDate','phone','email','preferredName','preferredLanguage','preferredContact'] as $field){
  $rejected=false;
  try{PatientData::validate(array_replace($base,[$field=>null]));}
  catch(InvalidArgumentException $e){$rejected=true;}
  if(!$rejected)throw new RuntimeException('Explicit null accepted: '.$field);
 }
 $minimal=PatientData::validate(['givenName'=>'Synthetic','familyName'=>'Fixture']);
 foreach(['birthDate','phone','email','preferredName','preferredLanguage','preferredContact'] as $field){
  if($minimal[$field]!=='')throw new RuntimeException('Missing optional field changed: '.$field);
 }
 echo "Explicit null and omitted field regressions OK\n";
 // Calendar boundaries independent of the date on which CI runs.
 foreach(['1900-02-28','2000-02-29','2004-02-29','0001-01-01',(new DateTimeImmutable('today'))->format('Y-m-d')] as $date){
  if(PatientData::validate(array_replace($base,['birthDate'=>$date]))['birthDate']!==$date)throw new RuntimeException('Valid date altered');
 }
 foreach(['1900-02-29','2001-02-29','2000-04-31','2000-00-01','2000-13-01',(new DateTimeImmutable('tomorrow'))->format('Y-m-d')] as $date){
  try{PatientData::validate(array_replace($base,['birthDate'=>$date]));}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid date accepted');
 }
 echo "Calendar boundary regressions OK\n";

foreach(['','phone','email','in_person'] as $channel){
 $r=PatientData::validate($base+['preferredContact'=>$channel,'preferredName'=>' Łucja ','preferredLanguage'=>' polski ','consent'=>true]);
 if($r['preferredContact']!==$channel||$r['preferredName']!=='Łucja'||$r['preferredLanguage']!=='polski'||isset($r['consent']))throw new RuntimeException('Unexpected preference');
}
foreach([['preferredContact'=>'sms'],['preferredName'=>str_repeat('ą',101)],['preferredLanguage'=>str_repeat('ą',61)],['preferredLanguage'=>"a\nb"]] as $patch){
 try{PatientData::validate($base+$patch);}catch(InvalidArgumentException $e){continue;}
 throw new RuntimeException('Invalid preference accepted');
}
foreach ([['givenName'=>"\u{200B}"], ['familyName'=>"\u{200D}\u{00A0}"]] as $patch) {
 try { PatientData::validate(array_replace($base,$patch)); } catch (InvalidArgumentException $e) { continue; }
 throw new RuntimeException('Invisible name accepted');
}

foreach (['givenName','familyName','phone','email','birthDate'] as $field) {
 foreach (["\u{0085}","\u{009F}"] as $control) {
  try { PatientData::validate(array_replace($base,[$field=>$control])); } catch (InvalidArgumentException $e) { continue; }
  throw new RuntimeException('Unicode control accepted: '.$field);
 }
}

require __DIR__.'/PatientAccessCases.php';
