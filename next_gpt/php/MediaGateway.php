<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/AtlasUpload.php';
require_once __DIR__.'/MediaIndex.php';
require_once __DIR__.'/CredentialStore.php';
require_once __DIR__.'/MasterKeyProvider.php';

/** Application layer shared by HTTP actions and future administration UI. */
final class MediaGateway {
    private WebDavClient $dav;
    private array $config;
    private AtlasUpload $atlas;
    public function __construct(array $config, private TransferHistory $history, private ?MediaIndex $index=null) {
        $this->config=$config;
        $this->dav = new WebDavClient($config);
        $this->atlas = AtlasUpload::fromClient($this->dav,new ChunkedUpload($config),$history);
    }
    public function browse(string $scope,string $path=''): array {
        return $this->dav->listEntries($scope,$path);
    }
    public function metadata(string $scope,string $path): array {
        return $this->dav->stat($scope,$path);
    }
    public function inspect(string $scope,string $path,?string $expected=null): array {
        return $this->dav->inspect($scope,$path,$expected);
    }
    public function updateText(string $path,string $text,string $etag,string $baseSha256): array {
        return $this->dav->updateText($path,$text,$etag,$baseSha256);
    }
    public function transferResource(string $scope,string $path,string $destination,bool $move): array {
        $status=$move ? $this->dav->move($scope,$path,$destination)
                      : $this->dav->copy($scope,$path,$destination);
        // 207 may contain individual failures for a collection.
        if ($status!==201) throw new \RuntimeException('Resource transfer not confirmed');
        if ($move && $scope==='private' && $this->index !== null) {
            try {
                $this->index->renamed($this->destination($scope),$path,$destination);
            } catch (\Throwable $e) {
                return ['operation'=>'move','scope'=>$scope,'path'=>$path,'destination'=>$destination,'warning'=>'rescan_required'];
            }
        }
        return ['operation'=>$move?'move':'copy','scope'=>$scope,'path'=>$path,'destination'=>$destination];
    }
    public function createFolder(string $scope,string $path): array {
        if (trim($path)==='') throw new \InvalidArgumentException('Folder required');
        $status=$this->dav->mkdir($scope,$path);
        if ($status!==201) throw new \RuntimeException('Folder creation not confirmed');
        return ['created'=>true,'path'=>$path,'scope'=>$scope];
    }
    public function download(string $scope,string $path,$stream): int {
        return $this->dav->download($scope,$path,$stream);
    }
    public function publish(string $scope,string $atlas,string $name,$stream,int $size): array {
        return $this->atlas->save($scope,$atlas,$name,$stream,$size);
    }
    public function text(string $scope,string $atlas,string $name,string $text): array {
        if (!in_array(strtolower(pathinfo($name,PATHINFO_EXTENSION)),['txt','md','csv','json','vtt','srt'],true) || strlen($text)>1048576) {
            throw new \InvalidArgumentException('Invalid text artifact');
        }
        $stream=fopen('php://temp','w+b');
        try {
            if(fwrite($stream,$text)!==strlen($text)) throw new \RuntimeException('Cannot stage text');
            rewind($stream);
            return $this->publish($scope,$atlas,$name,$stream,strlen($text));
        } finally { fclose($stream); }
    }
    private function destination(string $scope): string {
        return ($this->index ?? throw new \RuntimeException('Index unavailable'))->destination($this->config,$scope);
    }
    public function draftMedia(string $path,string $exercise,string $structure,string $author,string $license): array {
        return ($this->index ?? throw new \RuntimeException('Index unavailable'))->draft(
            $this->destination('private'),$path,$exercise,$structure,$author,$license,$this->dav->stat(...));
    }
    public function reviewDrafts(int $after): array {
        return ($this->index ?? throw new \RuntimeException('Index unavailable'))->pending($this->destination('private'),$after);
    }
    public function approveDraft(int $revision): void {
        ($this->index ?? throw new \RuntimeException('Index unavailable'))->approveRevision(
            $this->destination('private'),$revision,$this->dav->stat(...));
    }
    public function mediaCoverage(string $exercise,string $structure): array {
        return ($this->index ?? throw new \RuntimeException('Index unavailable'))->coverage(
            $this->destination('private'),$exercise,$structure,$this->dav->stat(...));
    }
    public function atlasMedia(string $exercise,string $structure,int $after,string $setVersion=''): array {
        return ($this->index ?? throw new \RuntimeException('Index unavailable'))->catalog(
            $this->destination('private'),$exercise,$structure,$this->dav->stat(...),$after,$setVersion);
    }
    public function indexMedia(string $scope,string $root): array {
        return ($this->index ?? throw new \RuntimeException('Index unavailable'))->scan($this->destination($scope),$scope,$root,$this->dav->listEntries(...),2000);
    }
    public function searchMedia(string $scope,string $term): array {
        return ($this->index ?? throw new \RuntimeException('Index unavailable'))->search($this->destination($scope),$scope,$term);
    }
    public function history(): array { return $this->history->recent(); }
}
