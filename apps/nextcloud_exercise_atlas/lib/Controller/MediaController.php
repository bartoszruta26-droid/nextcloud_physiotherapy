<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Controller;

use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\Files\File;
use OCP\Files\Folder;
use OCP\Files\IRootFolder;
use OCP\Http\Client\IClientService;
use OCP\IConfig;
use OCP\IRequest;
use OCP\IUserSession;

final class MediaController extends Controller
{
    public function __construct(IRequest $request, private IConfig $config,
        private IUserSession $session, private IRootFolder $files, private IClientService $clients)
    {
        parent::__construct('nextcloud_exercise_atlas', $request);
    }

    #[NoAdminRequired]
    public function index(string $id, int $after = 0, string $setVersion = ''): JSONResponse
    {
        $user = $this->session->getUser();
        if (!$user) return new JSONResponse([], 401);
        if (!preg_match('/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/D', $id) || $after < 0
            || ($setVersion !== '' && ($setVersion === 'latest' ? $after !== 0 : !preg_match('/^[a-f0-9]{64}$/D', $setVersion)))) {
            return new JSONResponse([], 400);
        }
        $cfg = $this->config->getSystemValue('next_gpt_atlas', []);
        $url = $cfg['url'] ?? '';
        $token = $cfg['token'] ?? '';
        $folder = $cfg['folder'] ?? '';
        if (!is_string($url) || !filter_var($url, FILTER_VALIDATE_URL) ||
            parse_url($url, PHP_URL_SCHEME) !== 'https' || parse_url($url, PHP_URL_USER) !== null ||
            !is_string($token) || !preg_match('/^[!-~]{32,512}$/D',$token) ||
            !is_string($folder) || !self::relative($folder)) return new JSONResponse([], 503);
        try {
            $root = $this->files->getUserFolder($user->getUID());
            if (!$root->nodeExists($folder)) return new JSONResponse([], 403);
            $base = $root->get($folder);
            if (!$base instanceof Folder || !$base->isReadable()) return new JSONResponse([], 403);
            $response = $this->clients->newClient()->post($url, [
                'headers'=>['Authorization'=>'Bearer '.$token,'Content-Type'=>'application/json'],
                'body'=>json_encode(['exercise'=>$id,'after'=>$after]
                    + ($setVersion === '' ? [] : ['setVersion'=>$setVersion]), JSON_THROW_ON_ERROR),
                'allow_redirects'=>false, 'timeout'=>20, 'connect_timeout'=>4,
            ]);
            if ($response->getStatusCode() !== 200) throw new \RuntimeException();
            $page = json_decode((string)$response->getBody(),true,16,JSON_THROW_ON_ERROR);
            $next = $page['next'] ?? null;
            if (($page['schema'] ?? null) !== 1 || !is_array($page['entries'] ?? null)
                || count($page['entries']) > 20 || ($next !== null && (!is_int($next) || $next <= $after))) {
                throw new \RuntimeException();
            }
            $meta = [];
            if ($setVersion !== '') {
                $version = $page['setVersion'] ?? null;
                if (!is_string($version) || !preg_match('/^[a-f0-9]{64}$/D', $version)
                    || !is_bool($page['restart'] ?? null) || !array_key_exists('next',$page)
                    || !is_int($page['unavailable'] ?? null) || $page['unavailable'] < 0) {
                    throw new \RuntimeException();
                }
                if ($page['restart'] || ($setVersion !== 'latest' && $version !== $setVersion)) {
                    return new JSONResponse(['items'=>[], 'next'=>null, 'restart'=>true],
                        200, ['Cache-Control'=>'private, no-store']);
                }
                $meta = ['restart'=>false, 'setVersion'=>$version];
            }
            $follow = ($cfg['follow_moves'] ?? false) === true;
            $items = [];
            foreach ($page['entries'] as $entry) {
                $path = $entry['path'] ?? '';
                if (($entry['exercise'] ?? null) !== $id || !is_string($path) || !self::relative($path)
                    || !is_string($entry['etag'] ?? null) || !is_string($entry['author'] ?? null)
                    || !is_string($entry['license'] ?? null) || !is_int($entry['approved'] ?? null)) continue;
                try {
                    $file = self::resolveFile($base, $path, $entry, $follow);
                    if (!$file instanceof File || !$file->isReadable()) continue;
                    if (isset($entry['fileId']) && $entry['fileId'] !== (string)$file->getId()) continue;
                    $etag = $file->getEtag();
                    if (!$etag || !in_array($entry['etag'],[$etag,'"'.$etag.'"'],true)) continue;
                    $items[] = ['fileId'=>(string)$file->getId(),'name'=>$file->getName(),
                        'author'=>$entry['author'],'license'=>$entry['license']];
                } catch (\OCP\Files\NotFoundException|\OCP\Files\NotPermittedException $e) {
                    continue;
                }
            }
            if ($meta) $meta['partial'] = $page['unavailable'] > 0 || count($items) !== count($page['entries']);
            return new JSONResponse($meta + ['items'=>$items,'next'=>$next],200,['Cache-Control'=>'private, no-store']);
        } catch (\Throwable $e) {
            return new JSONResponse([],502);
        }
    }

    private static function numericId(mixed $id): ?int
    {
        if (!is_string($id) || !preg_match('/^[1-9][0-9]{0,18}$/D', $id)) return null;
        $value = (int)$id;
        return (string)$value === $id ? $value : null;
    }

    private static function resolveFile(Folder $base, string $path, array $entry, bool $follow): ?File
    {
        try {
            $file = $base->get($path);
            if (!$file->isReadable()) return null;
            if ($file instanceof File && (!array_key_exists('fileId', $entry)
                || $entry['fileId'] === (string)$file->getId())) return $file;
        } catch (\OCP\Files\NotFoundException $e) {
            // Only a missing or replaced path may fall back to a stable ID.
        }
        return $follow ? self::relocated($base, $entry['fileId'] ?? null) : null;
    }

    private static function relocated(Folder $base, mixed $id): ?File
    {
        $number = self::numericId($id);
        if ($number === null) return null;
        $matches = $base->getById($number);
        if (count($matches) !== 1) return null;
        $candidate = reset($matches);
        if (!$candidate instanceof File || !$candidate->isReadable() ||
            (string)$candidate->getId() !== $id) return null;
        $prefix = rtrim($base->getPath(), '/') . '/';
        $absolute = $candidate->getPath();
        if (!str_starts_with($absolute, $prefix)) return null;
        $path = substr($absolute, strlen($prefix));
        if (!self::relative($path)) return null;
        $current = $base->get($path);
        if (!$current instanceof File || !$current->isReadable() ||
            $current->getPath() !== $absolute || (string)$current->getId() !== $id) return null;
        return $current;
    }

    private static function relative(string $path): bool
    {
        foreach (explode('/', $path) as $part) {
            if ($part === '' || $part[0] === '.' || preg_match('/[\\\\%\x00-\x1f\x7f]/',$part)) return false;
        }
        return true;
    }
}
