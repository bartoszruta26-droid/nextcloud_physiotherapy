<?php
declare(strict_types=1);
return ['routes' => [
 ['name'=>'pin#refresh','url'=>'/api/v1/pins/refresh','verb'=>'POST'],
 ['name'=>'pin#approve','url'=>'/api/v1/pins/approve','verb'=>'POST'],
 ['name'=>'media#index','url'=>'/api/v1/media','verb'=>'POST'],
 ['name'=>'page#index','url'=>'/','verb'=>'GET'],
 ['name'=>'exercise#index','url'=>'/api/v1/exercises','verb'=>'GET'],
 ['name'=>'exercise#create','url'=>'/api/v1/exercises','verb'=>'POST'],
 ['name'=>'exercise#update','url'=>'/api/v1/exercises/{id}','verb'=>'PUT'],
 ['name'=>'exercise#delete','url'=>'/api/v1/exercises/{id}','verb'=>'DELETE'],
 ['name'=>'exercise#share','url'=>'/api/v1/exercises/{id}/shares','verb'=>'POST'],
 ['name'=>'exercise#revoke','url'=>'/api/v1/exercises/{id}/shares','verb'=>'DELETE'],
]];