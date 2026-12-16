<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

/** Pure draft validation; no persistence or authorization implied. */
final class ProgramTemplateDraft {
    public static function normalize(string $title, array $days): array {
        $title = trim($title);
        if ($title === '' || strlen($title) > 240 || count($days) < 1 || count($days) > 90 || !array_is_list($days)) {
            throw new \InvalidArgumentException('Invalid template');
        }
        $result = [];
        foreach ($days as $day) {
            if (!is_array($day) || !array_is_list($day) || count($day) > 100) {
                throw new \InvalidArgumentException('Invalid day');
            }
            $items = [];
            foreach ($day as $item) {
                if (!is_string($item) || trim($item) === '' || strlen($item) > 128) {
                    throw new \InvalidArgumentException('Invalid exercise reference');
                }
                $items[] = trim($item);
            }
            $result[] = $items;
        }
        return ['title' => $title, 'days' => $result];
    }
}
