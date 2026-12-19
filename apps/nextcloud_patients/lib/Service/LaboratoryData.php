<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;

final class LaboratoryData {
    private static function label(mixed $v, int $max): string {
        if (!is_string($v) || trim($v)==='' || strlen($v)>$max || !preg_match('//u',$v)) {
            throw new \InvalidArgumentException('Invalid laboratory text');
        }
        return trim($v);
    }
    private static function number(mixed $v): float {
        if ((!is_int($v) && !is_float($v)) || !is_finite((float)$v)) {
            throw new \InvalidArgumentException('Invalid laboratory value');
        }
        return (float)$v;
    }
    public static function validate(array $input): array {
        $date=self::label($input['date']??null,10);
        $d=\DateTimeImmutable::createFromFormat('!Y-m-d',$date,new \DateTimeZone('UTC'));
        if (!$d || $d->format('Y-m-d')!==$date || $date>gmdate('Y-m-d')) {
            throw new \InvalidArgumentException('Invalid observation date');
        }
        $code=self::label($input['loinc']??null,20);
        if (!preg_match('/^[0-9]{1,10}-[0-9]$/D',$code)) {
            throw new \InvalidArgumentException('Invalid LOINC format');
        }
        $unit=self::label($input['unit']??null,40);
        if (!preg_match('~^[A-Za-z0-9%/.*^(){}+\\[\\]_-]+$~D',$unit)) {
            throw new \InvalidArgumentException('Invalid unit syntax');
        }
        $value=self::number($input['value']??null);
        $low=isset($input['low'])?self::number($input['low']):null;
        $high=isset($input['high'])?self::number($input['high']):null;
        if ($low!==null && $high!==null && $low>$high) {
            throw new \InvalidArgumentException('Reversed reference interval');
        }
        return ['date'=>$date,'loinc'=>$code,'name'=>self::label($input['name']??null,200),
            'unit'=>$unit,'value'=>$value,'low'=>$low,'high'=>$high,
            'flag'=>$low!==null && $value<$low?'L':($high!==null && $value>$high?'H':($low!==null && $high!==null?'N':null))];
    }
    public static function observation(array $input,string $patientId,string $observationId): array {
        foreach ([$patientId,$observationId] as $id) {
            if (!preg_match('/^[a-f0-9]{32}$/D',$id)) throw new \InvalidArgumentException('Invalid identifier');
        }
        $v=self::validate($input);
        $quantity=static fn(float $n):array=>['value'=>$n,'unit'=>$v['unit'],'system'=>'http://unitsofmeasure.org','code'=>$v['unit']];
        $out=['resourceType'=>'Observation','id'=>$observationId,'status'=>'unknown',
            'category'=>[['coding'=>[['system'=>'http://terminology.hl7.org/CodeSystem/observation-category','code'=>'laboratory']]]],
            'code'=>['coding'=>[['system'=>'http://loinc.org','code'=>$v['loinc'],'display'=>$v['name']]]],
            'subject'=>['reference'=>'Patient/'.$patientId],'effectiveDateTime'=>$v['date'],
            'valueQuantity'=>$quantity($v['value'])];
        $range=[];
        foreach (['low','high'] as $key) if ($v[$key]!==null) $range[$key]=$quantity($v[$key]);
        if ($range) $out['referenceRange']=[$range];
        if ($v['flag']!==null) $out['interpretation']=[['coding'=>[['system'=>'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation','code'=>$v['flag']]]]];
        return $out;
    }
    public static function trends(array $observations): array {
        if (count($observations)>10000) throw new \InvalidArgumentException('Too many observations');
        $groups=[];
        foreach ($observations as $row) {
            $v=self::validate($row);
            $groups[$v['loinc'].'|'.$v['unit']][]=$v;
        }
        foreach ($groups as &$rows) usort($rows,static fn(array $a,array $b):int=>strcmp($a['date'],$b['date']));
        unset($rows);
        return $groups;
    }
}
