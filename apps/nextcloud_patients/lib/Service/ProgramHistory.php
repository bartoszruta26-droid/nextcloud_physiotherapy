<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;

final class ProgramHistory {
    public const LIMIT = 500;
    private const FIELDS = ['activity','homeExercises','precautions','followUp'];

    /** Entries arrive newest first. A correction always follows its target in the record. */
    public static function summarize(iterable $entries): array {
        $corrected = $programs = [];
        $seen = 0;
        foreach ($entries as $entry) {
            if (++$seen > self::LIMIT) break;
            if ($entry['kind'] === 'correction') {
                $corrected[$entry['corrects']] = true;
                continue;
            }
            if ($entry['kind'] !== 'recommendation' || empty($entry['sourcePlans'])) continue;
            $details = array_intersect_key($entry['details'] ?? [], array_flip(self::FIELDS));
            $visited = [];
            foreach ($entry['sourcePlans'] as $ref) {
                if (!is_string($ref) || !preg_match('/^([a-f0-9]{32}):([1-9][0-9]{0,9})$/D',$ref,$parts)) continue;
                $id = $parts[1];
                if (isset($visited[$id])) continue;
                $visited[$id] = true;
                $programs[$id][] = [
                    'ref'=>$ref, 'title'=>$entry['sourceTitles'][$ref] ?? '',
                    'sequence'=>$entry['sequence'], 'date'=>$entry['eventDate'],
                    'corrected'=>isset($corrected[$entry['id']]),
                    'combined'=>count($entry['sourcePlans']) > 1, 'details'=>$details,
                ];
            }
        }
        foreach ($programs as &$rows) {
            $previous = null;
            for ($i=count($rows)-1; $i>=0; --$i) {
                if ($rows[$i]['corrected']) continue;
                if ($previous !== null) {
                    $rows[$i]['comparedTo'] = $previous['sequence'];
                    $rows[$i]['changed'] = [];
                    foreach (self::FIELDS as $key) {
                        if (($previous['details'][$key] ?? '') !== ($rows[$i]['details'][$key] ?? '')) {
                            $rows[$i]['changed'][] = $key;
                        }
                    }
                }
                $previous = $rows[$i];
            }
        }
        return ['programs'=>array_values($programs),'truncated'=>$seen > self::LIMIT];
    }
}
