<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/WorkspaceFactory.php';
require_once __DIR__.'/ConnectionTester.php';

final class AdminPanel
{
    public function __construct(private ServerRegistry $profiles, private WorkspaceFactory $factory) {}

    public static function authorize(array $server, string $key): bool
    {
        return strlen($key) >= 32
            && ($server['REMOTE_ADDR'] ?? '') === '127.0.0.1'
            && ($server['HTTP_HOST'] ?? '') === '127.0.0.1:8091'
            && ($server['PHP_AUTH_USER'] ?? '') === 'admin'
            && hash_equals($key, $server['PHP_AUTH_PW'] ?? '')
            && (($server['REQUEST_METHOD'] ?? '') === 'GET'
                || (($server['REQUEST_METHOD'] ?? '') === 'POST'
                    && ($server['HTTP_ORIGIN'] ?? '') === 'http://127.0.0.1:8091'));
    }

    public function execute(array $input): array
    {
        foreach ($input as $value) {
            if (!is_string($value) || strlen($value)>4096 || preg_match('/[\x00-\x1f\x7f]/', $value)) {
                throw new \InvalidArgumentException();
            }
        }
        $id = $input['id'] ?? '';
        ServerRegistry::validateId($id);
        $op = $input['op'] ?? '';
        $scope = $input['scope'] ?? 'private';
        if (!in_array($scope,['private','public'],true)) throw new \InvalidArgumentException();
        if ($op === 'create') {
            if (in_array($id,array_column($this->profiles->list(),'id'),true)) throw new \InvalidArgumentException();
            $config = array_intersect_key($input,array_flip([
                'NC_URL','NC_LOGIN','NC_FOLDER','NC_PASSWORD','NC_SHARE_TOKEN','NC_SHARE_PASSWORD'
            ]));
            if ((empty($config['NC_LOGIN']) && (!empty($config['NC_PASSWORD']) || !empty($config['NC_FOLDER'])))
                || (empty($config['NC_SHARE_TOKEN']) && !empty($config['NC_SHARE_PASSWORD']))) {
                throw new \InvalidArgumentException();
            }
            $this->profiles->put($id,$input['label'] ?? '',$config);
            return [['wynik'=>'Utworzono profil']];
        }
        $config = $this->profiles->get($id);
        if ($op === 'rotate') {
            $field = $scope === 'private' ? 'NC_PASSWORD' : 'NC_SHARE_PASSWORD';
            WebDavDestination::resolve($config,$scope);
            if (($input['password'] ?? '') === '') throw new \InvalidArgumentException();
            $this->factory->open($id)['index']->destination($config,$scope);
            $config[$field] = $input['password'];
            $labels = array_column($this->profiles->list(),'label','id');
            $this->profiles->put($id,$labels[$id],$config);
            return [['wynik'=>'Zmieniono hasło']];
        }
        if ($op === 'probe') return [(new ConnectionTester($config))->check($scope)];
        $gateway = $this->factory->open($id)['gateway'];
        return match ($op) {
            'history' => $gateway->history(),
            'browse' => array_map(static fn($row)=>array_intersect_key($row,
                array_flip(['name','directory','size','mime'])), $gateway->browse($scope,$input['path'] ?? '')),
            default => throw new \InvalidArgumentException(),
        };
    }

    public static function table(array $rows): string
    {
        if (!$rows) return '<p>Brak wpisów.</p>';
        $escape = static fn($v)=>htmlspecialchars(is_bool($v) ? ($v?'tak':'nie') : (string)$v, ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');
        $keys = array_keys(reset($rows));
        $html = '<table><thead><tr>';
        foreach ($keys as $key) $html .= '<th>'.$escape($key).'</th>';
        $html .= '</tr></thead><tbody>';
        foreach ($rows as $row) {
            $html .= '<tr>';
            foreach ($keys as $key) $html .= '<td>'.$escape($row[$key] ?? '').'</td>';
            $html .= '</tr>';
        }
        return $html.'</tbody></table>';
    }
}
