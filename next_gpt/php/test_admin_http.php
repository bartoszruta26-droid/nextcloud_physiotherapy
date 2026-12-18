<?php
declare(strict_types=1);
require_once __DIR__.'/AdminPanel.php';
use NextGpt\{ServerRegistry,CredentialStore,CredentialCipher};
$dir = sys_get_temp_dir().'/next-gpt-'.bin2hex(random_bytes(10));
mkdir($dir,0700);
$key = bin2hex(random_bytes(32));
$master = random_bytes(32);
$origin = 'http://127.0.0.1:8091';
$proc = proc_open([PHP_BINARY,'-S','127.0.0.1:8091','-t',__DIR__.'/admin'],
    [0=>['file','/dev/null','r'],1=>['file','/dev/null','w'],2=>['file','/dev/null','w']],$pipes,null,
    ['NEXT_GPT_DATA_DIR'=>$dir,'NEXT_GPT_ADMIN_KEY'=>$key,'NEXT_GPT_PHP_MASTER_KEY'=>base64_encode($master)]);
function requestPanel(int $expected, ?array $form=null, bool $auth=true, ?string $source=null): string {
    global $key,$origin;
    $ch = curl_init($origin.'/');
    curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT=>5,CURLOPT_PROXY=>'']);
    if ($auth) curl_setopt($ch,CURLOPT_USERPWD,'admin:'.$key);
    if ($form!==null) {
        curl_setopt($ch,CURLOPT_POSTFIELDS,http_build_query($form));
        curl_setopt($ch,CURLOPT_HTTPHEADER,['Origin: '.($source??$origin)]);
    }
    $body = curl_exec($ch);
    $code = curl_getinfo($ch,CURLINFO_RESPONSE_CODE);
    if ($code!==$expected || !is_string($body)) throw new Exception("HTTP $code expected $expected");
    foreach ([$key,'old-secret','new-secret','share-secret','<script>'] as $value) {
        if (str_contains($body,$value)) throw new Exception('Panel disclosure');
    }
    return $body;
}
try {
    for ($i=0;$i<100;$i++) {
        if (!proc_get_status($proc)['running']) throw new Exception('Panel failed to start');
        $socket = @fsockopen('127.0.0.1',8091,$errno,$message,0.1);
        if ($socket) { fclose($socket); break; }
        usleep(20000);
    }
    requestPanel(401,null,false);
    $html = requestPanel(200);
    if (!preg_match('/name="csrf" value="([a-f0-9]{64})"/',$html,$matches)) throw new Exception('Missing CSRF');
    $form = ['csrf'=>$matches[1],'id'=>'atlas'];
    requestPanel(401,$form,true,'https://example.invalid');
    requestPanel(403,['csrf'=>'wrong']);
    $create = $form+['op'=>'create','label'=>'<script>','NC_URL'=>'https://cloud.example.org',
        'NC_LOGIN'=>'user','NC_PASSWORD'=>'old-secret','NC_FOLDER'=>'Atlas','NC_SHARE_TOKEN'=>'share-secret'];
    if (!str_contains(requestPanel(200,$create),'&lt;script&gt;')) throw new Exception('Missing label');
    requestPanel(400,$create);
    requestPanel(200,$form+['op'=>'rotate','password'=>'new-secret','NC_URL'=>'https://wrong.example.org']);
    $cfg = (new ServerRegistry(new CredentialStore($dir.'/profiles.enc',new CredentialCipher($master))))->get('atlas');
    if ($cfg['NC_URL']!==$create['NC_URL'] || $cfg['NC_PASSWORD']!=='new-secret'
        || $cfg['NC_SHARE_TOKEN']!=='share-secret') throw new Exception('Incorrect rotation');
    requestPanel(200,$form+['op'=>'history']);
    requestPanel(200,$form+['op'=>'recovery','kind'=>'text']);
    requestPanel(200,$form+['op'=>'recovery','kind'=>'binary']);
    requestPanel(400,$form+['op'=>'retryJob','job'=>str_repeat('a',32)]);
    $url = 'https://gateway.example.org/actions';
    $schema = json_decode(requestPanel(200,$form+['op'=>'schema','url'=>$url]),true,32,JSON_THROW_ON_ERROR);
    if ($schema['servers'][0]['url']!==$url) throw new Exception('Wrong schema');
    echo "Admin HTTP tests passed\n";
} finally {
    proc_terminate($proc);
    proc_close($proc);
    $files = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir,FilesystemIterator::SKIP_DOTS),RecursiveIteratorIterator::CHILD_FIRST);
    foreach ($files as $file) $file->isDir()?rmdir($file->getPathname()):unlink($file->getPathname());
    rmdir($dir);
}
