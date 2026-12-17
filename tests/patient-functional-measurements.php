<?php
declare(strict_types=1);
use OCA\NextcloudPatients\Service\MedicalEntryData;
require_once __DIR__.'/../apps/nextcloud_patients/lib/Service/MedicalEntryData.php';

$entry = ['kind'=>'measurement','eventDate'=>'2020-01-01','body'=>'Test'];
$mrc = ['metric'=>'MRC','unit'=>'pkt','method'=>'Test manualny MRC · Zgięcie',
        'bodyRegion'=>'Bark','side'=>'left','value'=>'0'];
$rom = ['metric'=>'ROM czynny','method'=>'Goniometria czynna · Zgięcie','unit'=>'°','value'=>'-2,5'] + $mrc;
foreach ([$mrc, ['value'=>'5'] + $mrc, $rom, ['metric'=>'ROM bierny'] + $rom] as $details) {
    $result = MedicalEntryData::validate($entry + ['details'=>$details]);
    if ($result['details']['value'] !== str_replace(',','.',$details['value'])) {
        throw new RuntimeException('Unexpected result');
    }
}
foreach ([['value'=>'6'] + $mrc, ['value'=>'1.5'] + $mrc, ['unit'=>'kg'] + $mrc,
          ['side'=>''] + $rom, ['bodyRegion'=>' '] + $mrc, ['unit'=>'pkt'] + $rom] as $details) {
    try {
        MedicalEntryData::validate($entry + ['details'=>$details]);
    } catch (InvalidArgumentException $expected) {
        continue;
    }
    throw new RuntimeException('Invalid measurement accepted');
}

$vas=['metric'=>'VAS 100 mm','unit'=>'mm','method'=>'VAS','value'=>'0'];
foreach(['0','0,1','34.5','99,999999','100','100.0'] as $value){
    $result=MedicalEntryData::validate($entry+['details'=>['value'=>$value]+$vas]);
    if($result['details']['value']!==str_replace(',','.',$value))throw new RuntimeException('Unexpected VAS value');
}
foreach([['value'=>'-1'],['value'=>'101'],['value'=>'100,000001'],['unit'=>'cm'],['value'=>'']] as $change){
    try {
        MedicalEntryData::validate($entry+['details'=>$change+$vas]);
    } catch(InvalidArgumentException $expected){continue;}
    throw new RuntimeException('Invalid VAS measurement accepted');
}
$exam=['kind'=>'examination']+$entry;
$marker=['markerType'=>'Blizna','markerRegion'=>'FJ1554M · test','markerSide'=>'Lewa','markerNote'=>'Test'];
MedicalEntryData::validate($exam);
foreach(['Blizna','Uraz','Obszar terapii'] as $type){
    MedicalEntryData::validate($exam+['details'=>['markerType'=>$type]+$marker]);
}
foreach([['markerSide'=>''],['markerRegion'=>' '],['markerType'=>'unknown'],['markerNote'=>str_repeat('a',501)]] as $change){
    try {
        MedicalEntryData::validate($exam+['details'=>$change+$marker]);
    } catch(InvalidArgumentException $expected){continue;}
    throw new RuntimeException('Invalid marker accepted');
}
