<?php
declare(strict_types=1);
use NextGpt\{AdminPanel,CredentialStore,MasterKeyProvider,ServerRegistry,WorkspaceFactory};
require_once dirname(__DIR__).'/AdminPanel.php';
ini_set('display_errors','0');
header('Cache-Control: no-store');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'");
header('X-Content-Type-Options: nosniff');
$key = getenv('NEXT_GPT_ADMIN_KEY') ?: '';
if (PHP_SAPI !== 'cli-server' || !AdminPanel::authorize($_SERVER,$key)) {
    if ($_SERVER['REQUEST_METHOD']==='GET') header('WWW-Authenticate: Basic realm="Next GPT"');
    http_response_code(401);
    exit;
}
umask(0077);
$csrf = hash_hmac('sha256','next-gpt-admin-v1',$key);
$result = '';
try {
    $dir = getenv('NEXT_GPT_DATA_DIR');
    if (!$dir || !is_dir($dir) || is_link($dir) || (fileperms($dir)&0077)) throw new RuntimeException();
    if (in_array($_POST['op']??'', ['create','rotate'], true)) {
        $lock = fopen($dir.'/profiles.lock','c');
        if (!$lock || !flock($lock,LOCK_EX)) throw new RuntimeException();
    }
    $registry = new ServerRegistry(new CredentialStore($dir.'/profiles.enc',MasterKeyProvider::fromEnvironment()));
    $root = $dir.'/workspaces';
    if (!is_dir($root) && !mkdir($root,0700) && !is_dir($root)) throw new RuntimeException();
    $panel = new AdminPanel($registry,new WorkspaceFactory($registry,$root));
    if ($_SERVER['REQUEST_METHOD']==='POST') {
        if (!is_string($_POST['csrf']??null) || !hash_equals($csrf,$_POST['csrf'])) {
            http_response_code(403);
            exit;
        }
        if (($_POST['op']??'')==='schema') {
            $url = $_POST['url']??'';
            if (!is_string($url) || !preg_match('~^https://[a-zA-Z0-9.-]+(?::[0-9]+)?(?:/[a-zA-Z0-9_-]+)*/?$~D',$url)) {
                throw new InvalidArgumentException();
            }
            $schema = json_decode(file_get_contents(dirname(__DIR__).'/openapi.json'),true,32,JSON_THROW_ON_ERROR);
            $schema['servers'] = [['url'=>rtrim($url,'/')]];
            header('Content-Type: application/json');
            header('Content-Disposition: attachment; filename="openapi.json"');
            echo json_encode($schema,JSON_THROW_ON_ERROR|JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE);
            exit;
        }
        $op = $_POST['op'] ?? '';
        if (in_array($op,['recovery','inspectJob','retryJob'],true)) {
            $id=$_POST['id']??'';
            $workspace=(new WorkspaceFactory($registry,$root))->open($id);
            $service=$workspace['recovery'];
            $kind=$_POST['kind']??'text';
            $offset=filter_var($_POST['offset']??'0',FILTER_VALIDATE_INT);
            if ($offset===false || $offset<0 || $offset>10000000) throw new InvalidArgumentException();
            $result='<h2>Przerwane publikacje · '.htmlspecialchars($id).'</h2>';
            if ($op!=='recovery') {
                $retry=$op==='retryJob';
                if ($retry && ($_POST['confirmed']??'')!=='yes') throw new InvalidArgumentException();
                $status=$service->reconcile($kind,$_POST['job']??'',$workspace['gateway']->inspect(...),$retry);
                $result.='<p>'.match ($status) {
                    'complete'=>'Kopia zgodna. Zakończono bez ponownego wysyłania.',
                    'queued'=>'Przywrócono zadanie do kolejki.',
                    'missing'=>'Brak kopii. Można zlecić ponowienie.',
                    'conflict'=>'Inna zawartość w Nextcloud. Zapis zablokowany.',
                    'damaged'=>'Brak poprawnej kopii lokalnej.',
                    'manual'=>'Udział publiczny wymaga ręcznej kontroli.',
                    default=>'Nie można potwierdzić stanu pliku. Zapis zablokowany.'
                }.'</p>';
            }
            $rows=$service->pending($kind,$offset);
            $form='<form method="post"><input type="hidden" name="csrf" value="'.$csrf.'">'
                .'<input type="hidden" name="id" value="'.htmlspecialchars($id).'">'
                .'<input type="hidden" name="kind" value="'.htmlspecialchars($kind).'">';
            if (!$rows) $result.='<p>Brak kolejnych zadań.</p>';
            foreach ($rows as $row) {
                $result.=AdminPanel::table([$row]);
                if ($row['scope']!=='private') {
                    $result.='<p>Sprawdź udział publiczny ręcznie.</p>';
                    continue;
                }
                $result.=$form.'<input type="hidden" name="job" value="'.htmlspecialchars($row['id']).'">'
                    .'<input type="hidden" name="offset" value="'.$offset.'">'
                    .'<button name="op" value="inspectJob">Sprawdź i rozlicz zgodną kopię</button>'
                    .'<label><input type="checkbox" name="confirmed" value="yes"> Potwierdzam ponowienie przy braku pliku</label>'
                    .'<button name="op" value="retryJob">Sprawdź i ponów</button></form>';
            }
            if (count($rows)===20) $result.=$form.'<input type="hidden" name="offset" value="'.($offset+20).'">'
                .'<button name="op" value="recovery">Następne zadania</button></form>';
        } elseif ($op === 'review' || $op === 'approve') {
            $id = $_POST['id'] ?? '';
            $gateway = (new WorkspaceFactory($registry,$root))->open($id)['gateway'];
            $after = filter_var($_POST['after'] ?? '0',FILTER_VALIDATE_INT);
            if ($after===false || $after<0) throw new InvalidArgumentException();
            if ($op === 'approve') {
                $revision = filter_var($_POST['revision'] ?? '',FILTER_VALIDATE_INT);
                if (!$revision || $revision<1 || ($_POST['confirmed']??'')!=='yes') throw new InvalidArgumentException();
                $gateway->approveDraft($revision);
                $result = '<p>Zatwierdzono wersję '.$revision.'.</p>';
            }
            $rows = $gateway->reviewDrafts($after);
            $result .= '<h2>Materiały do zatwierdzenia · '.htmlspecialchars($id).'</h2>';
            $form = '<form method="post"><input type="hidden" name="csrf" value="'.$csrf.'">'
                .'<input type="hidden" name="id" value="'.htmlspecialchars($id).'">';
            if (!$rows) $result .= '<p>Brak kolejnych szkiców.</p>';
            foreach ($rows as $row) {
                $result .= AdminPanel::table([$row]).$form
                    .'<input type="hidden" name="after" value="'.$after.'">'
                    .'<input type="hidden" name="revision" value="'.(int)$row['revision'].'">'
                    .'<label><input required type="checkbox" name="confirmed" value="yes"> Sprawdzono plik w Nextcloud, powiązania i licencję</label>'
                    .'<button name="op" value="approve">Zatwierdź w katalogu atlasów</button></form>';
            }
            if (count($rows)===50) $result .= $form.'<input type="hidden" name="after" value="'.(int)end($rows)['revision'].'">'
                .'<button name="op" value="review">Następne materiały</button></form>';
        } else {
            $result = AdminPanel::table($panel->execute($_POST));
        }
    }
    $profiles = $registry->list();
} catch (Throwable $e) {
    http_response_code(400);
    $result = '<p>Operacja nie powiodła się. Sprawdź profil, konfigurację i dostęp do serwera.</p>';
    $profiles = [];
}
?>
<!doctype html><html lang="pl"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Next GPT · Administracja</title>
<style>body{font:16px system-ui;max-width:65rem;margin:auto;padding:1rem;color:#19324a}
form,section{padding:1rem;background:#eef5fa;border-radius:.7rem;margin:1rem 0;overflow:auto}
label{display:block;margin:.5rem}input,select,button{padding:.55rem;max-width:90%;font:inherit}
button{background:#075984;color:white;border:0;border-radius:.4rem;margin:.3rem}
td,th{padding:.5rem;text-align:left;border-bottom:1px solid #adc6d6}</style>
<h1>Next GPT · Profile Nextcloud</h1>
<?php if ($result!==''): ?><section><h2>Wynik</h2><?= $result ?></section><?php endif ?>
<section><?= AdminPanel::table($profiles) ?></section>
<?php if ($profiles): ?>
<form method="post" autocomplete="off">
<input type="hidden" name="csrf" value="<?= $csrf ?>">
<label>Profil <select name="id">
<?php foreach ($profiles as $row): ?>
<option <?= ($_POST['id']??'')===$row['id']?'selected':'' ?>><?= htmlspecialchars($row['id']) ?></option>
<?php endforeach ?></select></label>
<label>Źródło <select name="scope"><option value="private">Prywatne</option>
<option value="public" <?= ($_POST['scope']??'')==='public'?'selected':'' ?>>Udział publiczny</option></select></label>
<label>Folder względny <input name="path" placeholder="Anatomia/Obrazy"></label>
<button name="op" value="browse">Pokaż pliki</button>
<button name="op" value="probe">Sprawdź połączenie</button>
<button name="op" value="history">Historia profilu</button>
<label>Przerwane publikacje <select name="kind"><option value="text">Teksty</option><option value="binary">Multimedia</option></select></label>
<button name="op" value="recovery">Odzyskaj transfery</button>
<button name="op" value="review">Sprawdź szkice prywatne</button>
</form>
<form method="post" autocomplete="off">
<input type="hidden" name="csrf" value="<?= $csrf ?>">
<h2>Zmiana hasła</h2>
<label>Identyfikator profilu <input required name="id"></label>
<label>Rodzaj <select name="scope"><option value="private">Hasło aplikacyjne</option>
<option value="public">Hasło udziału</option></select></label>
<label>Nowe hasło <input required type="password" name="password" autocomplete="new-password"></label>
<button name="op" value="rotate">Zapisz nowe hasło</button></form>
<?php endif ?>
<form method="post" autocomplete="off">
<h2>Nowy profil</h2>
<input type="hidden" name="csrf" value="<?= $csrf ?>">
<label>Identyfikator <input required name="id" placeholder="atlas"></label>
<label>Nazwa <input required name="label"></label>
<label>Serwer HTTPS <input required type="url" name="NC_URL"></label>
<label>Login <input name="NC_LOGIN"></label>
<label>Folder prywatny <input name="NC_FOLDER"></label>
<label>Hasło aplikacyjne <input type="password" name="NC_PASSWORD"></label>
<label>Token udziału <input type="password" name="NC_SHARE_TOKEN"></label>
<label>Hasło udziału <input type="password" name="NC_SHARE_PASSWORD"></label>
<button name="op" value="create">Utwórz profil</button></form>
<form method="post">
<input type="hidden" name="csrf" value="<?= $csrf ?>">
<label>Adres HTTPS bramki <input type="url" required name="url"></label>
<button name="op" value="schema">Pobierz schemat GPT Actions</button></form></html>
