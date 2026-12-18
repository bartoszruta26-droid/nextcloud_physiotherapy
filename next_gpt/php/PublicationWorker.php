<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/PublicationQueue.php';
require_once __DIR__.'/MediaGateway.php';
final class PublicationWorker
{
    public function __construct(private PublicationQueue $queue,private \Closure $publish) {}
    public function run(int $limit=100): int
    {
        if ($limit<1 || $limit>1000) throw new \InvalidArgumentException('Invalid limit');
        $count=0;
        while ($count<$limit && ($job=$this->queue->claim())!==null) {
            $p=$job['payload'];
            try {
                $result=($this->publish)($p['scope'],$p['atlas'],$p['name'],$p['text']);
            } catch (\Throwable $e) {
                $this->queue->finish($job['id'],$job['lease'],false,['error'=>'publication_uncertain']);
                ++$count; continue;
            }
            $this->queue->finish($job['id'],$job['lease'],true,$result);
            ++$count;
        }
        return $count;
    }
}
