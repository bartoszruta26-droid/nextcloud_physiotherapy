<?php
declare(strict_types=1);
use OCA\NextcloudPatients\Service\MedicalEntryData;
require_once __DIR__.'/../apps/nextcloud_patients/lib/Service/MedicalEntryData.php';
$entry=['kind'=>'functional_scale','eventDate'=>'2020-01-01','body'=>'Test'];
foreach(MedicalEntryData::SCALE_PRESETS as $name=>$preset){
    $details=['instrument'=>$name,'instrumentVersion'=>$preset['version'],'minimum'=>'0',
        'maximum'=>(string)$preset['max'],'method'=>'Test','score'=>'0'];
    foreach(['0',(string)$preset['max']] as $score){
        MedicalEntryData::validate($entry+['details'=>['score'=>$score]+$details]);
    }
    $invalid=[['score'=>'0.5'],['score'=>'-1'],['maximum'=>'999'],['minimum'=>'-1'],['score'=>'999']];
    if($preset['step']===5)$invalid[]=['score'=>'1'];
    foreach($invalid as $change){
        try {
            MedicalEntryData::validate($entry+['details'=>$change+$details]);
        } catch(InvalidArgumentException $expected){continue;}
        throw new RuntimeException('Invalid score accepted for '.$name);
    }
}
