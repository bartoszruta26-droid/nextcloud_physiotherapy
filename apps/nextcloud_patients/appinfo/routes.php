<?php
declare(strict_types=1);
return ['routes'=>[
 ['name'=>'page#index','url'=>'/','verb'=>'GET'],
 ['name'=>'patient#index','url'=>'/api/v1/patients','verb'=>'GET'],
 ['name'=>'patient#create','url'=>'/api/v1/patients','verb'=>'POST'],
 ['name'=>'patient#update','url'=>'/api/v1/patients/{id}','verb'=>'PUT'],
 ['name'=>'patient#archive','url'=>'/api/v1/patients/{id}/archive','verb'=>'POST'],
 ['name'=>'patient#restore','url'=>'/api/v1/patients/{id}/restore','verb'=>'POST'],
 ['name'=>'patient#auditHistory','url'=>'/api/v1/patients/{id}/audit','verb'=>'GET'],
 ['name'=>'patient#medicalIndex','url'=>'/api/v1/patients/{id}/medical','verb'=>'GET'],
 ['name'=>'patient#measurementHistory','url'=>'/api/v1/patients/{id}/measurements','verb'=>'GET'],
 ['name'=>'patient#medicalAppend','url'=>'/api/v1/patients/{id}/medical','verb'=>'POST'],
 ['name'=>'laboratory#index','url'=>'/api/v1/patients/{id}/laboratory','verb'=>'GET'],
 ['name'=>'laboratory#append','url'=>'/api/v1/patients/{id}/laboratory','verb'=>'POST'],
 ['name'=>'laboratory#fhir','url'=>'/api/v1/patients/{id}/laboratory/fhir','verb'=>'GET'],
 ['name'=>'laboratory#import','url'=>'/api/v1/patients/{id}/laboratory/import','verb'=>'POST'],
]];