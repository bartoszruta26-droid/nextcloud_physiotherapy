<?php
declare(strict_types=1);
namespace OCP {
    class IRequest {}
    class IConfig {
        public function getSystemValue($key,$default) {
            return ['url'=>'https://example.test/index.php/atlasMedia','token'=>str_repeat('a',64),'folder'=>'Atlas'];
        }
    }
    class IUserSession {
        public function getUser() {return $this;}
        public function getUID() {return 'viewer';}
    }
}
namespace OCP\AppFramework {
    class Controller {public function __construct(...$args) {}}
}
namespace OCP\AppFramework\Http {
    class JSONResponse {
        public function __construct(public array $data,public int $status,array $headers=[]) {}
    }
}
namespace OCP\Files {
    class File {
        public function __construct(private string $path) {}
        public function isReadable() {return $this->path!=='denied';}
        public function getEtag() {return 'v1';}
        public function getId() {return 42;}
        public function getName() {return $this->path;}
    }
    class Folder {
        public function isReadable() {return true;}
        public function get($path) {return new File($path);}
    }
    class IRootFolder {
        public bool $shared=true;
        public function getUserFolder($uid) {return $this;}
        public function nodeExists($path) {return $this->shared;}
        public function get($path) {return new Folder();}
    }
}
namespace OCP\Http\Client {
    class IClientService {
        public array $body=[];
        public function newClient() {return $this;}
        public function post($url,$options) {
            $this->body=json_decode($options['body'],true);
            return $this;
        }
        public function getStatusCode() {return 200;}
        public function getBody() {
            $row=$this->body+['etag'=>'"v1"','approved'=>123,'author'=>'A','license'=>'CC0'];
            return json_encode(['schema'=>1,'entries'=>[
                ['path'=>'ok.png','fileId'=>'42']+$row,['path'=>'replacement','fileId'=>'43']+$row,['path'=>'denied']+$row,
                ['path'=>'../outside']+$row,['path'=>'changed','etag'=>'v2']+$row,
                ['path'=>'wrong','exercise'=>'other','structure'=>'other']+$row,
                ['path'=>'draft','approved'=>null]+$row
            ],'next'=>22]);
        }
    }
}
namespace {
    foreach (['exercise'=>'exercise','anatomy'=>'structure'] as $app=>$field) {
        require dirname(__DIR__,2).'/apps/nextcloud_'.$app.'_atlas/lib/Controller/MediaController.php';
        $class='OCA\\Nextcloud'.ucfirst($app).'Atlas\\Controller\\MediaController';
        $files=new OCP\Files\IRootFolder();
        $client=new OCP\Http\Client\IClientService();
        $controller=new $class(new OCP\IRequest(),new OCP\IConfig(),new OCP\IUserSession(),$files,$client);
        $r=$controller->index('demo',1);
        if ($client->body!==[$field=>'demo','after'=>1] || $r->status!==200 ||
            array_column($r->data['items'],'name')!==['ok.png'] || $r->data['next']!==22) {
            throw new LogicException('Atlas visibility failure');
        }
        $files->shared=false;
        if ($controller->index('demo')->status!==403 || $controller->index('../bad')->status!==400) {
            throw new LogicException('Access control failure');
        }
    }
    echo "Atlas consumers passed\n";
}
