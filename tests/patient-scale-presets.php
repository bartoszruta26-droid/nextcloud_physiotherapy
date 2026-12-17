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
$berg=['instrument'=>'Berg Balance Scale','instrumentVersion'=>'BBS 14','minimum'=>'0',
       'maximum'=>'56','method'=>'Test','score'=>'56','bergItems'=>implode(',',array_fill(0,14,'4'))];
MedicalEntryData::validate($entry+['details'=>$berg]);
foreach([['score'=>'55'],['bergItems'=>'4,4'],['bergItems'=>'5,'.str_repeat('4,',12).'3'],
         ['instrument'=>'Other']] as $change){
    try {
        MedicalEntryData::validate($entry+['details'=>$change+$berg]);
    } catch(InvalidArgumentException $expected){continue;}
    throw new RuntimeException('Invalid Berg assessment accepted');
}
$bi=['instrument'=>'Barthel Index','instrumentVersion'=>'BI 0–100','minimum'=>'0',
     'maximum'=>'100','method'=>'Test','score'=>'100','barthelItems'=>'10,5,5,10,10,10,10,15,15,10'];
MedicalEntryData::validate($entry+['details'=>$bi]);
MedicalEntryData::validate($entry+['details'=>['score'=>'0','barthelItems'=>'0,0,0,0,0,0,0,0,0,0']+$bi]);
foreach([['score'=>'95'],['barthelItems'=>'10,5'],['barthelItems'=>'5,10,5,10,10,10,10,15,15,10'],
         ['instrumentVersion'=>'Other'],['barthelItems'=>'9,5,5,10,10,10,10,15,15,11']] as $change){
    try {
        MedicalEntryData::validate($entry+['details'=>$change+$bi]);
    } catch(InvalidArgumentException $expected){continue;}
    throw new RuntimeException('Invalid Barthel assessment accepted');
}
$poma=['instrument'=>'Tinetti','instrumentVersion'=>'POMA 0–28','minimum'=>'0',
       'maximum'=>'28','method'=>'Test','score'=>'28','tinettiItems'=>'1,2,2,2,2,2,1,1,1,2,1,1,1,1,1,1,1,2,2,1'];
MedicalEntryData::validate($entry+['details'=>$poma]);
MedicalEntryData::validate($entry+['details'=>['score'=>'0','tinettiItems'=>implode(',',array_fill(0,20,'0'))]+$poma]);
foreach([['score'=>'27'],['tinettiItems'=>'1,2'],['instrumentVersion'=>'Other'],
         ['tinettiItems'=>'2,1,2,2,2,2,1,1,1,2,1,1,1,1,1,1,1,2,2,1']] as $change){
    try {
        MedicalEntryData::validate($entry+['details'=>$change+$poma]);
    } catch(InvalidArgumentException $expected){continue;}
    throw new RuntimeException('Invalid Tinetti assessment accepted');
}

$nih=['instrument'=>'NIHSS','instrumentVersion'=>'NIHSS 0–42','minimum'=>'0',
      'maximum'=>'42','method'=>'Test','score'=>'42','nihssItems'=>'3,2,2,2,3,3,4,4,4,4,2,2,3,2,2'];
MedicalEntryData::validate($entry+['details'=>$nih]);
MedicalEntryData::validate($entry+['details'=>['score'=>'0','nihssItems'=>implode(',',array_fill(0,15,'0'))]+$nih]);
foreach([['score'=>'41'],['nihssItems'=>'0,UN'],['instrumentVersion'=>'Other'],
         ['nihssItems'=>'2,3,2,2,3,3,4,4,4,4,2,2,3,2,2']] as $change){
    try {
        MedicalEntryData::validate($entry+['details'=>$change+$nih]);
    } catch(InvalidArgumentException $expected){continue;}
    throw new RuntimeException('Invalid NIHSS assessment accepted');
}

$odi=['instrument'=>'ODI','instrumentVersion'=>'ODI 2.0','minimum'=>'0','maximum'=>'50',
      'method'=>'ODI · suma punktów z ocenionych sekcji','score'=>'16','odiItems'=>'5,5,5,1,0,0,0,0,0,0'];
MedicalEntryData::validate($entry+['details'=>$odi]);
MedicalEntryData::validate($entry+['details'=>['maximum'=>'45','odiItems'=>'5,5,5,1,0,0,0,0,0,X']+$odi]);
foreach([['score'=>'15'],['maximum'=>'45'],['odiItems'=>'5,5,5,1,0,0,0,0,X,X'],
         ['odiItems'=>'6,5,5,0,0,0,0,0,0,0'],['odiItems'=>'']] as $change){
    try {
        MedicalEntryData::validate($entry+['details'=>$change+$odi]);
    } catch(InvalidArgumentException $expected){continue;}
    throw new RuntimeException('Invalid ODI assessment accepted');
}

foreach([['DASH',30,27,'0.93'],['QuickDASH',11,10,'2.5']] as [$name,$n,$min,$rounded]){
    $items=array_pad(array_fill(0,$min,'1'),$n,'X');
    $items[0]='2';
    $d=['instrument'=>$name,'instrumentVersion'=>$name.' '.$n,'minimum'=>'0','maximum'=>'100',
        'method'=>'Wskaźnik ograniczeń i objawów','score'=>$rounded,'dashItems'=>implode(',',$items)];
    MedicalEntryData::validate($entry+['details'=>$d]);
    foreach(['1'=>'0','5'=>'100'] as $point=>$total){
        MedicalEntryData::validate($entry+['details'=>['score'=>$total,'dashItems'=>implode(',',array_fill(0,$n,$point))]+$d]);
    }
    $items[$min-1]='X';
    foreach([['score'=>'45'],['dashItems'=>implode(',',$items)],['dashItems'=>''],['maximum'=>'101'],
             ['dashItems'=>implode(',',array_fill(0,$n,'0'))]] as $change){
        try {
            MedicalEntryData::validate($entry+['details'=>$change+$d]);
        } catch(InvalidArgumentException $expected){continue;}
        throw new RuntimeException('Invalid DASH assessment accepted');
    }
}
