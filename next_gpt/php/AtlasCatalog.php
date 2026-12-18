<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__ . '/WebDavDestination.php';

/** Deterministic catalog paths, shared by private and public uploads. */
final class AtlasCatalog
{
    private const TEXT = ['txt','md','csv','json','vtt','srt'];
    private const IMAGE = ['png','jpg','jpeg','webp','gif'];
    private const AUDIO = ['mp3','wav','ogg','m4a','opus','flac'];
    private const VIDEO = ['mp4','webm','mov'];

    public static function kind(string $name): string
    {
        $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
        return match (true) {
            in_array($ext, ['vtt','srt'], true) => 'captions',
            in_array($ext, self::TEXT, true) => 'text',
            in_array($ext, self::IMAGE, true) => 'image',
            in_array($ext, self::AUDIO, true) => 'audio',
            in_array($ext, self::VIDEO, true) => 'video',
            default => throw new \InvalidArgumentException('Unsupported atlas media'),
        };
    }

    public static function plan(string $atlas, string $name): array
    {
        if (!in_array($atlas, ['Ćwiczenia','Anatomia'], true) || str_contains($name, '/')) {
            throw new \InvalidArgumentException('Invalid atlas or filename');
        }
        WebDavDestination::path($name);
        $category = match (self::kind($name)) {
            'text','captions' => 'Opisy',
            'image' => 'Obrazy',
            'video' => 'Filmy',
            'audio' => 'Audio',
        };
        $folder = $atlas . '/' . $category;
        return ['folders'=>[$atlas,$folder], 'path'=>$folder.'/'.$name, 'category'=>$category];
    }
}
