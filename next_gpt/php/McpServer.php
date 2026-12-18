<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/ActionRouter.php';

/** Stateless JSON-RPC MCP tool adapter over the authenticated application router. */
final class McpServer
{
    public function __construct(private ActionRouter $router,private string $authorization,private array $schema, private ?ProfileAccess $access=null) {}
    private function tools(): array
    {
        $tools=[];
        foreach ($this->schema['paths'] as $path) {
            $op=$path['post']??null;
            if (!$op || in_array($op['operationId'], ['upload','enqueueBinary'], true)) continue;
            $tools[]=['name'=>$op['operationId'],'description'=>$op['summary'],
                'inputSchema'=>$op['requestBody']['content']['application/json']['schema']];
        }
        return $tools;
    }
    public function handle(array $request): ?array
    {
        if (!$this->router->authorize($this->authorization)) throw new \RuntimeException('Unauthorized',401);
        $id=$request['id']??null;
        $base=['jsonrpc'=>'2.0','id'=>$id];
        if (($request['jsonrpc']??null)!=='2.0'||!is_string($request['method']??null)) return $base+['error'=>['code'=>-32600,'message'=>'Invalid Request']];
        $method=$request['method'];
        if (!array_key_exists('id',$request)) return null;
        $params=$request['params']??[];
        if (!is_array($params)) return $base+['error'=>['code'=>-32602,'message'=>'Invalid params']];
        try {
            switch ($method) {
                case 'initialize':
                    $version=$params['protocolVersion']??'2025-03-26';
                    if (!in_array($version,['2025-03-26','2025-06-18'],true)) $version='2025-06-18';
                    $result=['protocolVersion'=>$version,'capabilities'=>['tools'=>(object)[]],'serverInfo'=>['name'=>'next-gpt','version'=>'0.5.0']];
                    break;
                case 'ping': $result=(object)[]; break;
                case 'tools/list': $result=['tools'=>$this->tools()]; break;
                case 'tools/call':
                    $name=$params['name']??null;
                    $args=$params['arguments']??[];
                    if (!is_string($name)||!is_array($args)||!in_array($name,array_column($this->tools(),'name'),true)) return $base+['error'=>['code'=>-32602,'message'=>'Invalid tool arguments']];
                    try {
                        if ($this->access && !$this->access->permits($name, $args)) {
                            return $base+['error'=>['code'=>-32602,'message'=>'Forbidden destination']];
                        }
                        $data=$this->router->dispatch($this->authorization,$name,$args);
                        $result=['content'=>[['type'=>'text','text'=>json_encode($data,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE)]]];
                    } catch (\Throwable $e) {
                        $result=['isError'=>true,'content'=>[['type'=>'text','text'=>'Operation failed']]];
                    }
                    break;
                default: return $base+['error'=>['code'=>-32601,'message'=>'Method not found']];
            }
            return $base+['result'=>$result];
        } catch (\Throwable $e) {return $base+['error'=>['code'=>-32603,'message'=>'Internal error']];}
    }
}
