<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;

/** Structural validation only; not clinical interpretation or authorization. */
final class MeasurementDraft {
    public static function normalize(string $type, float $value, string $unit, string $measuredAt): array {
        $type = trim($type);
        $unit = trim($unit);
        $date = \DateTimeImmutable::createFromFormat('!Y-m-d', $measuredAt);
        if ($type === '' || strlen($type) > 120 || $unit === '' || strlen($unit) > 40 ||
            !is_finite($value) || !$date || $date->format('Y-m-d') !== $measuredAt) {
            throw new \InvalidArgumentException('Invalid measurement draft');
        }
        return ['type' => $type, 'value' => $value, 'unit' => $unit, 'measuredAt' => $measuredAt];
    }
}
