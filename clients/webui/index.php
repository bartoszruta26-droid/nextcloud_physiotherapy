<?php
declare(strict_types=1);
header('Cache-Control: no-store');
header("Content-Security-Policy: default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'");
if (!in_array($_SERVER['HTTP_HOST'] ?? '', ['127.0.0.1:8765','localhost:8765'],true)) {http_response_code(403);exit;}
$kind=($_GET['kind']??'')==='plans'?'plans':'exercises';
$term=is_string($_GET['q']??null)?substr($_GET['q'],0,640):'';
$bin=dirname(__DIR__,2).'/build/physio-tui';
$rows=[];$error='';
if (!is_executable($bin)) {$error='Najpierw zbuduj klienta C++ w katalogu build.';}
else {
 $proc=proc_open([$bin,'list',$kind,$term],[0=>['file','/dev/null','r'],1=>['pipe','w'],2=>['file','/dev/null','w']],$pipes);
 if(is_resource($proc)){
  $raw=stream_get_contents($pipes[1],50*1024*1024+1);fclose($pipes[1]);$code=proc_close($proc);
  try {if($code!==0||strlen($raw)>50*1024*1024)throw new RuntimeException();$rows=json_decode($raw,true,512,JSON_THROW_ON_ERROR);}catch(Throwable $e){$error='Nie można odczytać biblioteki.';}
 }else $error='Nie można uruchomić klienta.';
}
function h(string $s):string{return htmlspecialchars($s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
?>
<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Physiotherapy — lokalnie</title><link rel="stylesheet" href="/style.css">
<h1>Biblioteka lokalna</h1><nav><a href="/?kind=exercises">Ćwiczenia</a> | <a href="/?kind=plans">Konspekty</a></nav>
<form method="get"><input type="hidden" name="kind" value="<?=h($kind)?>"><label>Szukaj <input name="q" value="<?=h($term)?>"></label><button>Szukaj</button></form>
<?php if($error!==''):?><p role="alert"><?=h($error)?></p><?php endif;?>
<ul><?php foreach($rows as $row):?><li><?=h((string)$row['title'])?></li><?php endforeach;?></ul>
</html>
