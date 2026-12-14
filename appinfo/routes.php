<?php
declare(strict_types=1);
return ['routes' => [
 ['name'=>'page#index','url'=>'/','verb'=>'GET'],
 ['name'=>'exercise#index','url'=>'/api/v1/exercises','verb'=>'GET'],
 ['name'=>'exercise#create','url'=>'/api/v1/exercises','verb'=>'POST'],
 ['name'=>'exercise#update','url'=>'/api/v1/exercises/{id}','verb'=>'PUT'],
 ['name'=>'exercise#delete','url'=>'/api/v1/exercises/{id}','verb'=>'DELETE'],
 ['name'=>'exercise#share','url'=>'/api/v1/exercises/{id}/shares','verb'=>'POST'],
 ['name'=>'exercise#revoke','url'=>'/api/v1/exercises/{id}/shares','verb'=>'DELETE'],
 ['name'=>'plan#index','url'=>'/api/v1/plans','verb'=>'GET'],
 ['name'=>'plan#create','url'=>'/api/v1/plans','verb'=>'POST'],
 ['name'=>'plan#update','url'=>'/api/v1/plans/{id}','verb'=>'PUT'],
 ['name'=>'plan#importSnapshot','url'=>'/api/v1/plans/import-snapshot','verb'=>'POST'],
 ['name'=>'plan#duplicate','url'=>'/api/v1/plans/{id}/duplicate','verb'=>'POST'],
 ['name'=>'plan#delete','url'=>'/api/v1/plans/{id}','verb'=>'DELETE'],
]];