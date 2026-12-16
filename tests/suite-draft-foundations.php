<?php
declare(strict_types=1);
require __DIR__.'/../lib/Service/ProgramTemplateDraft.php';
require __DIR__.'/../apps/nextcloud_patients/lib/Service/MeasurementDraft.php';
use OCA\NextcloudPhysiotherapy\Service\ProgramTemplateDraft as Template;
use OCA\NextcloudPatients\Service\MeasurementDraft as Measurement;
function check(bool $ok): void { if (!$ok) throw new RuntimeException('Assertion failed'); }
function rejects(callable $fn): void {
    try { $fn(); } catch (InvalidArgumentException $e) { return; }
    throw new RuntimeException('Expected invalid argument');
}
check(Template::normalize(' Plan ', [['exercise-1'], []]) === ['title'=>'Plan','days'=>[['exercise-1'],[]]]);
rejects(fn()=>Template::normalize('', [[]]));
rejects(fn()=>Template::normalize('Plan', []));
rejects(fn()=>Template::normalize('Plan', [[null]]));
rejects(fn()=>Template::normalize('Plan', [2=>[]]));
check(Measurement::normalize('length', 10.5, 'cm', '2024-02-29')['value'] === 10.5);
rejects(fn()=>Measurement::normalize('length', INF, 'cm', '2024-02-29'));
rejects(fn()=>Measurement::normalize('length', 1, '', '2024-02-29'));
rejects(fn()=>Measurement::normalize('length', 1, 'cm', '2025-02-29'));
echo "PASS suite draft foundations\n";
