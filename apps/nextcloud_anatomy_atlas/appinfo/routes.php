<?php
declare(strict_types=1);
return ['routes'=>[
 ['name'=>'media#index','url'=>'/api/v1/media','verb'=>'POST'],['name'=>'page#model','url'=>'/model/{id}','verb'=>'GET'],['name'=>'page#index','url'=>'/','verb'=>'GET'],['name'=>'catalogue#index','url'=>'/api/v1/structures','verb'=>'GET'],['name'=>'catalogue#show','url'=>'/api/v1/structures/{id}','verb'=>'GET']]];
