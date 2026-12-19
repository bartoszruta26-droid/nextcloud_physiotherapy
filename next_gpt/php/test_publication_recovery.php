<?php
declare(strict_types=1);
use NextGpt\{PublicationRecovery,PublicationQueue,BinaryPublicationQueue};
require_once __DIR__.'/WorkspaceFactory.php';
$text=new PDO('sqlite::memory:');
$binary=new PDO('sqlite::memory:');
$root=sys_get_temp_dir().'/recovery-'.bin2hex(random_bytes(12));
$files=new BinaryPublicationQueue($binary,$root);
$queue=new PublicationQueue($text);
$service=new PublicationRecovery($text,$binary,$root);
$missing=static fn()=>throw new RuntimeException('missing',404);
$ok=static fn()=>['matches'=>true,'bytes'=>3];
function checkRecovery($actual,$expected): void {
    if ($actual!==$expected) throw new Exception('Expected '.$expected.', got '.var_export($actual,true));
}
try {
    $queue->enqueue([['scope'=>'private','atlas'=>'Anatomia','name'=>'x.txt','text'=>'abc']]);
    $job=$queue->claim();
    $queue->finish($job['id'],$job['lease'],false);
    $id=$job['id'];
    checkRecovery($service->pending('text')[0]['sha256'],hash('sha256','abc'));
    checkRecovery($service->reconcile('text',$id,$missing),'missing');
    checkRecovery($service->reconcile('text',$id,static fn()=>throw new RuntimeException('denied',403),true),'unavailable');
    checkRecovery($service->reconcile('text',$id,static fn()=>['matches'=>false],true),'conflict');
    checkRecovery($service->reconcile('text',$id,$missing,true),'queued');
    $job=$queue->claim();
    checkRecovery($job['payload']['text'],'abc');
    $queue->finish($id,$job['lease'],false);
    checkRecovery($service->reconcile('text',$id,$ok),'complete');
    foreach (['private','public'] as $scope) {
        $stream=fopen('php://temp','w+b');
        fwrite($stream,'abc');
        rewind($stream);
        $id=$files->enqueue($scope,'Anatomia','test.png',$stream,3);
        fclose($stream);
        $files->run(static fn()=>throw new RuntimeException());
        if ($scope==='public') {
            checkRecovery($service->reconcile('binary',$id,static fn()=>throw new Exception('Public lookup'),true),'manual');
            continue;
        }
        file_put_contents($root.'/'.$id,'xyz');
        checkRecovery($service->reconcile('binary',$id,$missing,true),'damaged');
        file_put_contents($root.'/'.$id,'abc');
        checkRecovery($service->reconcile('binary',$id,$missing,true),'queued');
        $files->run(static fn()=>throw new RuntimeException());
        checkRecovery($service->reconcile('binary',$id,$ok),'complete');
        checkRecovery(file_exists($root.'/'.$id),false);
    }
    echo "Publication recovery passed\n";
} finally {
    foreach (glob($root.'/*') as $path) unlink($path);
    if (file_exists($root.'/.worker')) unlink($root.'/.worker');
    rmdir($root);
}
