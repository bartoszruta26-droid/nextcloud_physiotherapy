<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;

final class LaboratoryFhirImport {
 private static function fail(): never {throw new \InvalidArgumentException('Unsupported laboratory FHIR resource');}
 public static function parse(array $bundle,string $patient): array {
  if (!preg_match('/^[a-f0-9]{32}$/D',$patient)||($bundle['resourceType']??null)!=='Bundle'||($bundle['type']??null)!=='collection') self::fail();
  $entries=$bundle['entry']??null;
  if (!is_array($entries)||!array_is_list($entries)||count($entries)<1||count($entries)>100) self::fail();
  $out=[];$seen=[];
  foreach ($entries as $entry) {
   $r=$entry['resource']??null;
   if (!is_array($r)||($r['resourceType']??null)!=='Observation'||($r['subject']['reference']??null)!=='Patient/'.$patient||($r['status']??null)!=='final') self::fail();
   if (isset($r['component'])||isset($r['dataAbsentReason'])||isset($r['modifierExtension'])) self::fail();
   $id=$r['id']??null;
   if (!is_string($id)||!preg_match('/^[A-Za-z0-9.-]{1,64}$/D',$id)||isset($seen[$id])) self::fail();
   $seen[$id]=true;
   $coding=$r['code']['coding']??[];
   $matches=array_values(array_filter($coding,static fn($c)=>is_array($c)&&($c['system']??null)==='http://loinc.org'));
   if (count($matches)!==1) self::fail();
   $q=$r['valueQuantity']??null;
   if (!is_array($q)||($q['system']??null)!=='http://unitsofmeasure.org'||isset($q['comparator'])) self::fail();
   $unit=$q['code']??null;
   $date=$r['effectiveDateTime']??null;
   if (!is_string($date)||!preg_match('/^\d{4}-\d{2}-\d{2}$/D',$date)) self::fail();
   $v=['date'=>$date,'loinc'=>$matches[0]['code']??null,'name'=>$matches[0]['display']??($r['code']['text']??null),'unit'=>$unit,'value'=>$q['value']??null];
   $ranges=$r['referenceRange']??[];
   if (!is_array($ranges)||count($ranges)>1) self::fail();
   foreach (['low','high'] as $key) if (isset($ranges[0][$key])) {
    $bound=$ranges[0][$key];
    if (($bound['system']??null)!=='http://unitsofmeasure.org'||($bound['code']??null)!==$unit||isset($bound['comparator'])||!isset($bound['value'])) self::fail();
    $v[$key]=$bound['value'];
   }
   $out[]=LaboratoryData::validate($v);
  }
  return $out;
 }
}
