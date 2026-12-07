<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\HasAutoCode;
use MongoDB\Laravel\Eloquent\Model;

/** Productos */
class Product extends Model
{
    use Auditable, HasAutoCode;

    public const CODE_PREFIX = 'PRD';

    protected $connection = 'mongodb';

    protected $table = 'products';

    protected $fillable = ['code', 'name', 'brand', 'price'];

    protected $casts = ['price' => 'float'];
}
