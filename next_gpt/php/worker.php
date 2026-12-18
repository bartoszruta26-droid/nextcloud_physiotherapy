<?php
declare(strict_types=1);
use NextGpt\{PublicationQueue,PublicationWorker,MediaGateway,CredentialStore,MasterKeyProvider,TransferHistory};
require_once __DIR__.'/PublicationWorker.php';
if (PHP_SAPI!=='cli') {http_response_code(404);exit;}
umask(0077);
$dir=getenv('NEXT_GPT_DATA_DIR');
if (!is_string($dir)||!is_dir($dir)||is_link($dir)||(fileperms($dir)&0077)!==0) throw new RuntimeException('Invalid data directory');
$store=new CredentialStore($dir.'/settings.enc',MasterKeyProvider::fromEnvironment());
$gateway=new MediaGateway($store->load(),new TransferHistory(new PDO('sqlite:'.$dir.'/transfers.sqlite')));
$worker=new PublicationWorker(new PublicationQueue(new PDO('sqlite:'.$dir.'/publication.sqlite')),$gateway->text(...));
echo $worker->run()." jobs processed\n";
