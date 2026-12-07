<?php

namespace App\Models\Concerns;

use App\Services\CodeGenerator;
use Illuminate\Database\Eloquent\Model;

/**
 * Asigna un código automático al crear el documento (ej. PRF-0001).
 * El modelo que use este trait debe definir la constante CODE_PREFIX.
 *
 * @mixin Model
 *
 * @method static void creating(\Closure|string $callback)
 */
trait HasAutoCode
{
    /**
     * Laravel ejecuta automáticamente los métodos boot{NombreDelTrait}
     * al arrancar el modelo; aquí se registra el evento "creating".
     */
    protected static function bootHasAutoCode(): void
    {
        static::creating(function ($model) {
            if (empty($model->code)) {
                $model->code = app(CodeGenerator::class)
                    ->next($model->getTable(), $model::CODE_PREFIX);
            }
        });
    }
}
