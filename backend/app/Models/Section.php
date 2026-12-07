<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

/**
 * Sección del sistema (productos, usuarios, perfiles).
 * Los perfiles referencian las secciones por su clave (`key`).
 */
class Section extends Model
{
    protected $connection = 'mongodb';

    protected $table = 'sections';

    protected $fillable = ['key', 'name'];
}
