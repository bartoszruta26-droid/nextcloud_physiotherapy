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
