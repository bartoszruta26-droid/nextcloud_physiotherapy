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
$scale=fn($id,$seq,$score,$version='1',$maximum='10',$context='')=>['kind'=>'functional_scale','id'=>$id,'eventDate'=>'2024-01-01','sequence'=>$seq,'details'=>['instrument'=>'Synthetic','instrumentVersion'=>$version,'method'=>'Manual','score'=>$score,'minimum'=>'0','maximum'=>$maximum,'context'=>$context]];
$s=H::summarize([$scale('a',2,'4.5'),$scale('b',1,'3'),$scale('c',3,'9'),['kind'=>'correction','corrects'=>'c'],$scale('d',4,'6','2'),$scale('e',5,'11'),$scale('f',6,'6','1','20'),$scale('g',7,'6','1','10','other'),$make('m','2024-01-01',8,'5')]);
if(!$s['complete']||$s['excluded']!==2||count($s['groups'])!==5)throw new RuntimeException('Unexpected scale history');
$first=array_values(array_filter($s['groups'],fn($g)=>($g['kind']??null)==='functional_scale'&&$g['version']==='1'&&$g['maximum']==='10'&&$g['context']===''))[0];
if(array_column($first['points'],'value')!==['3','4.5'])throw new RuntimeException('Invalid scale chronology');
echo "Measurement history tests OK\n";
