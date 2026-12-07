<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

/** Sección del sistema; los perfiles la referencian por su clave (key). */
class Section extends Model
{
    protected $connection = 'mongodb';

    protected $table = 'sections';

    protected $fillable = ['key', 'name'];
}
