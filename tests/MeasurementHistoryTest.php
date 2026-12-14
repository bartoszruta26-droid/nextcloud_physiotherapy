<?php
declare(strict_types=1);
require __DIR__.'/../apps/nextcloud_patients/lib/Service/MeasurementHistory.php';
use OCA\NextcloudPatients\Service\MeasurementHistory as H;
$make=fn($id,$date,$sequence,$value,$unit='deg',$side='left')=>['id'=>$id,'kind'=>'measurement','eventDate'=>$date,'sequence'=>$sequence,'details'=>['metric'=>'Example','value'=>$value,'unit'=>$unit,'method'=>'Synthetic','side'=>$side]];
$r=H::summarize([$make('b','2024-03-01',2,'12.5'),$make('a','2024-02-01',1,'10'),$make('c','2024-03-02',3,'99'),['kind'=>'correction','corrects'=>'c'],$make('d','2024-03-03',5,'10','cm'),$make('e','2024-03-03',6,'11','deg','right')]);
if(!$r['complete']||$r['excluded']!==1||count($r['groups'])!==3)throw new RuntimeException('Unexpected history');
$left=array_values(array_filter($r['groups'],fn($g)=>$g['unit']==='deg'&&$g['side']==='left'))[0];
if(array_column($left['points'],'value')!==['10','12.5'])throw new RuntimeException('Invalid chronology');
if(H::summarize(array_fill(0,H::LIMIT+1,['kind'=>'visit']))['complete'])throw new RuntimeException('Unbounded history');
if(H::summarize([$make('f','2024-03-03',7,'NaN')])['excluded']!==1)throw new RuntimeException('Invalid measurement accepted');
echo "Measurement history tests OK\n";
