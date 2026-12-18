<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/MediaGateway.php';
require_once __DIR__.'/PublicationQueue.php';

/** Explicit operation allowlist; authentication must precede dispatch. */
final class ActionRouter {
    public function __construct(private MediaGateway $gateway,private string $token,private ?PublicationQueue $queue=null,private ?BinaryPublicationQueue $binary=null) {
        if(strlen($token)<32) throw new \InvalidArgumentException('Strong API token required');
    }
    public function authorize(string $authorization): bool {
        return hash_equals('Bearer '.$this->token,$authorization);
    }
    private static function field(array $input,string $key,string $default=''): string {
        $v=$input[$key]??$default;
        if(!is_string($v)) throw new \InvalidArgumentException('Invalid field');
        return $v;
    }
    public function dispatch(string $authorization,string $action,array $input): array {
        if(!$this->authorize($authorization)) throw new \RuntimeException('Unauthorized',401);
        $scope=self::field($input,'scope','private');
        $path=self::field($input,'path');
        if (in_array($action,['draftMedia','atlasMedia','mediaCoverage','updateText'],true) && $scope!=='private') {
            throw new \InvalidArgumentException('Private atlas only');
        }
        return match($action) {
            'enqueueBatch'=>['batch'=>$this->publicationQueue()->enqueue($input['items']??[])],
            'batchStatus'=>['jobs'=>$this->publicationQueue()->status(self::field($input,'batch'))],
            'draftMedia'=>$this->gateway->draftMedia($path,self::field($input,'exercise'),self::field($input,'structure'),
                self::field($input,'author'),self::field($input,'license')),
            'mediaCoverage'=>$this->gateway->mediaCoverage(self::field($input,'exercise'),self::field($input,'structure')),
            'atlasMedia'=>$this->gateway->atlasMedia(self::field($input,'exercise'),self::field($input,'structure'),
                is_int($input['after']??0) ? ($input['after']??0) : throw new \InvalidArgumentException('Invalid cursor'), self::field($input,'setVersion')),
            'indexMedia'=>$this->gateway->indexMedia($scope,$path),
            'searchMedia'=>['entries'=>$this->gateway->searchMedia($scope,self::field($input,'term'))],
            'binaryStatus'=>['job'=>($this->binary ?? throw new \RuntimeException('Binary queue unavailable'))->status(self::field($input,'id'))],
            'updateText'=>is_string($input['text']??null) && ($input['confirm']??false)===true
                ? $this->gateway->updateText($path,$input['text'],self::field($input,'etag'),self::field($input,'baseSha256'))
                : throw new \InvalidArgumentException('Confirmation and text required'),
            'readText'=>$this->gateway->inspect($scope,$path),
            'verifyFile'=>$this->gateway->inspect($scope,$path,self::field($input,'sha256')),
            'copyResource'=>$this->gateway->transferResource($scope,$path,self::field($input,'destination'),false),
            'moveResource'=>($input['confirmMove']??false)===true
                ? $this->gateway->transferResource($scope,$path,self::field($input,'destination'),true)
                : throw new \InvalidArgumentException('Move confirmation required'),
            'createFolder'=>$this->gateway->createFolder($scope,$path),
            'browse'=>['entries'=>$this->gateway->browse($scope,$path)],
            'metadata'=>$this->gateway->metadata($scope,$path),
            'history'=>['transfers'=>$this->gateway->history()],
            'publishText'=>$this->gateway->text($scope,self::field($input,'atlas'),self::field($input,'name'),self::field($input,'text')),
            default=>throw new \InvalidArgumentException('Unknown operation'),
        };
    }
    private function publicationQueue(): PublicationQueue {
        return $this->queue ?? throw new \RuntimeException('Publication queue unavailable');
    }
    public function enqueueBinary(string $authorization,array $input,$stream,int $size): array {
        if(!$this->authorize($authorization)) throw new \RuntimeException('Unauthorized',401);
        return ['id'=>($this->binary ?? throw new \RuntimeException('Binary queue unavailable'))->enqueue(self::field($input,'scope','private'),self::field($input,'atlas'),self::field($input,'name'),$stream,$size)];
    }
    public function upload(string $authorization,array $input,$stream,int $size): array {
        if(!$this->authorize($authorization)) throw new \RuntimeException('Unauthorized',401);
        return $this->gateway->publish(self::field($input,'scope','private'),self::field($input,'atlas'),self::field($input,'name'),$stream,$size);
    }
}
