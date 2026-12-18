<?php
declare(strict_types=1);

namespace OCP {
    interface IRequest {}
    interface IConfig {}
    interface IUserSession {}
}
namespace OCP\Files {
    interface IRootFolder {}
    interface Folder {}
    interface File {}
}
namespace OCP\Http\Client { interface IClientService {} }
namespace OCP\AppFramework {
    class Controller { public function __construct(...$args) {} }
}
namespace OCP\AppFramework\Http {
    class JSONResponse {
        public function __construct(public array $data, public int $status=200, array $headers=[]) {}
    }
}
namespace {
    final class Fixture implements \OCP\IRequest, \OCP\IConfig, \OCP\IUserSession,
        \OCP\Files\IRootFolder, \OCP\Files\Folder, \OCP\Http\Client\IClientService {
        public array $page = [];
        public array $request = [];
        public function getUser() { return $this; }
        public function getUID() { return 'tester'; }
        public function getSystemValue(...$args) {
            return ['url'=>'https://example.org/catalog','token'=>str_repeat('x',32),'folder'=>'Atlas'];
        }
        public function getUserFolder($uid) { return $this; }
        public function nodeExists($path) { return true; }
        public function get($path) { return $this; }
        public function isReadable() { return true; }
        public function newClient() { return $this; }
        public function post($url,$options) {
            $this->request=json_decode($options['body'],true,16,JSON_THROW_ON_ERROR);
            return $this;
        }
        public function getStatusCode() { return 200; }
        public function getBody() { return json_encode($this->page); }
    }
    function expectPage(bool $ok): void {
        if (!$ok) throw new LogicException('Atlas version contract failed');
    }
    foreach (['anatomy'=>'structure','exercise'=>'exercise'] as $app=>$field) {
        require dirname(__DIR__,2)."/apps/nextcloud_{$app}_atlas/lib/Controller/MediaController.php";
        $class='OCA\\Nextcloud'.ucfirst($app).'Atlas\\Controller\\MediaController';
        $f=new Fixture();
        $controller=new $class($f,$f,$f,$f,$f);
        $version=str_repeat('a',64);
        $f->page=['schema'=>1,'entries'=>[],'next'=>21,'unavailable'=>1,'restart'=>false,'setVersion'=>$version];
        $first=$controller->index('ex1',0,'latest');
        expectPage($first->status===200 && $first->data['partial'] && $first->data['setVersion']===$version);
        expectPage($f->request[$field]==='ex1' && $f->request['setVersion']==='latest');
        expectPage($controller->index('ex1',21,'latest')->status===400);
        $f->page['next']=null;
        $f->page['setVersion']=str_repeat('b',64);
        $changed=$controller->index('ex1',21,$version);
        expectPage($changed->data===['items'=>[],'next'=>null,'restart'=>true]);
        expectPage($f->request['after']===21 && $f->request['setVersion']===$version);
        unset($f->page['setVersion']);
        expectPage($controller->index('ex1',0,'latest')->status===502);
        expectPage($controller->index('ex1')->data===['items'=>[],'next'=>null]);
    }
    echo "Both atlas controller contracts passed\n";
}
