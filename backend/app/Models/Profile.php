<?php

namespace App\Models;

use App\Models\Concerns\HasAutoCode;
use MongoDB\Laravel\Eloquent\Model;

class Profile extends Model
{
    use HasAutoCode;

    public const CODE_PREFIX = 'PRF';

    protected $connection = 'mongodb';
    protected $table = 'profiles';
    protected $fillable = ['code', 'name', 'sections'];
}
