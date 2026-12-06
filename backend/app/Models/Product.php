<?php

namespace App\Models;

use App\Models\Concerns\HasAutoCode;
use MongoDB\Laravel\Eloquent\Model;
use App\Models\Concerns\Auditable;
class Product extends Model
{
    use HasAutoCode, Auditable;

    public const CODE_PREFIX = 'PRD';

    protected $connection = 'mongodb';
    protected $table = 'products';
    protected $fillable = ['code', 'name', 'brand', 'price'];
    protected $casts = ['price' => 'float'];
}
