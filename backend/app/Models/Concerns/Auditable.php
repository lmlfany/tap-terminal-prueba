<?php

namespace App\Models\Concerns;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Arr;

/**
 * Registra en la bitácora las altas, cambios y bajas del modelo.
 * Nunca guarda la contraseña ni el token de sesión.
 *
 * @mixin Model
 *
 * @method static void created(\Closure|string $callback)
 * @method static void updated(\Closure|string $callback)
 * @method static void deleted(\Closure|string $callback)
 */
trait Auditable
{
    protected static array $auditExcluded = ['password', 'remember_token', 'updated_at'];

    protected static function bootAuditable(): void
    {
        static::created(function ($model) {
            AuditLog::record($model, 'created', null, Arr::except($model->getAttributes(), static::$auditExcluded));
        });

        static::updated(function ($model) {
            $changed = array_keys($model->getChanges());
            $relevant = array_diff($changed, ['updated_at']);

            if (empty($relevant)) {
                return;
            }

            $before = Arr::except($model->getOriginal(), static::$auditExcluded);
            $after = Arr::except($model->getAttributes(), static::$auditExcluded);

            if (in_array('password', $relevant, true)) {
                $after['password'] = '[actualizada]';
            }

            AuditLog::record($model, 'updated', $before, $after, $relevant);
        });

        static::deleted(function ($model) {
            AuditLog::record($model, 'deleted', Arr::except($model->getAttributes(), static::$auditExcluded), null);
        });
    }
}
