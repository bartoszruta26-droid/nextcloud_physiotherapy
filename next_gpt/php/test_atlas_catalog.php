<?php
declare(strict_types=1);
require_once __DIR__ . '/AtlasCatalog.php';
use NextGpt\AtlasCatalog;
foreach (['opis.md'=>'Opisy','mięsień.PNG'=>'Obrazy','ruch.mp4'=>'Filmy'] as $name=>$category) {
    foreach (['Anatomia','Ćwiczenia'] as $atlas) {
        $folder = $atlas.'/'.$category;
        if (AtlasCatalog::plan($atlas,$name) !== ['folders'=>[$atlas,$folder],'path'=>$folder.'/'.$name,'category'=>$category]) {
            throw new LogicException('Invalid catalog plan');
        }
    }
}
foreach ([['Other','a.png'],['Anatomia','../a.png'],['Anatomia','a.php'],['Anatomia','a%2fb.png'],['Anatomia','.hidden.png'],['Anatomia','a\\b.png']] as [$atlas,$name]) {
    try {
        AtlasCatalog::plan($atlas,$name);
        throw new LogicException('Invalid media accepted');
    } catch (InvalidArgumentException $e) {}
}
echo "Atlas catalog tests passed\n";
