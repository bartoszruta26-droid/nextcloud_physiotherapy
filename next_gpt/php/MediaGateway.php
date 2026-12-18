<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/AtlasUpload.php';
require_once __DIR__.'/CredentialStore.php';
require_once __DIR__.'/MasterKeyProvider.php';

/** Application layer shared by HTTP actions and future administration UI. */
final class MediaGateway {
    private WebDavClient $dav;
    private AtlasUpload $atlas;
    public function __construct(array $config, private TransferHistory $history) {
        $this->dav = new WebDavClient($config);
        $this->atlas = AtlasUpload::fromClient($this->dav,new ChunkedUpload($config),$history);
    }
    public function browse(string $scope,string $path=''): array {
        return $this->dav->listEntries($scope,$path);
    }
    public function metadata(string $scope,string $path): array {
        return $this->dav->stat($scope,$path);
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
    public function history(): array { return $this->history->recent(); }
}
