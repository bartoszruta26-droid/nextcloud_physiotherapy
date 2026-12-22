<?php
declare(strict_types=1);
namespace OCP\AppFramework { class Controller {} }
namespace OCP\Files {
    class NotFoundException extends \Exception {}
    class NotPermittedException extends \Exception {}
    class File {
        public function __construct(private string $path, private int $id=42, private bool $read=true) {}
        public function getPath(): string {return $this->path;}
        public function getId(): int {return $this->id;}
        public function isReadable(): bool {return $this->read;}
    }
    class Folder {
        public array $nodes=[], $hits=[];
        public int $calls=0;
        public function getPath(): string {return '/user/files/atlas';}
        public function getById(int $id): array {$this->calls++; return $this->hits;}
        public function get(string $path): File {
            if ($path==='denied') throw new NotPermittedException();
            return $this->nodes[$path] ?? throw new NotFoundException();
        }
    }
}
namespace {
    use OCP\Files\File;
    use OCP\Files\Folder;
    foreach (['Exercise','Anatomy'] as $name) {
        require_once __DIR__.'/../apps/nextcloud_'.strtolower($name).'_atlas/lib/Controller/MediaController.php';
        $method=new ReflectionMethod('OCA\\Nextcloud'.$name.'Atlas\\Controller\\MediaController','resolveFile');
        $base=new Folder();
        $new=new File('/user/files/atlas/sub/new');
        $base->nodes['sub/new']=$new;
        $base->hits=[$new];
        $resolve=static fn($path='old',$id='42',$follow=true)=>$method->invoke(null,$base,$path,['fileId'=>$id],$follow);
        check($resolve('old','42',false)===null);
        foreach (['042','-1',42,null,'9999999999999999999'] as $invalid) check($resolve('old',$invalid)===null);
        check($base->calls===0);
        check($resolve()===$new);
        $base->nodes['old']=new File('/user/files/atlas/old',23);
        check($resolve()===$new);
        $calls=$base->calls;
        try {$resolve('denied');throw new RuntimeException('unexpected access');}
        catch (OCP\Files\NotPermittedException $e) {check($base->calls===$calls);}
        foreach ([[],[$new,$new],[new File('/user/files/atlas-private/file')],
            [new File('/user/files/atlas/.hidden')],[new File('/user/files/atlas/sub/new',42,false)],
            [new File('/user/files/atlas/sub/new',43)]] as $hits) {
            $base->hits=$hits;
            check($resolve()===null);
        }
        $base->hits=[$new];
        $base->nodes['sub/new']=new File('/user/files/atlas/sub/new',23);
        check($resolve()===null);
    }
}
