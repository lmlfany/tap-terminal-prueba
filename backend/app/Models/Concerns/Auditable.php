<?php

namespace App\Models\Concerns;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Arr;

/**
 * Registra altas, cambios y bajas en la bitácora (sin contraseña ni token)
 *
 * @mixin Model
 *
 * @method static void created(\Closure|string $callback)
 * @method static void updated(\Closure|string $callback)
 * @method static void deleted(\Closure|string $callback)
 */
trait Auditable
{
    /** Fuera de la foto: secretos y metadatos (el id ya va en model_id). */
    protected static array $auditExcluded = ['_id', 'id', 'password', 'remember_token', 'created_at', 'updated_at'];

    /** Acción y autor del próximo cambio, cuando no son los de por defecto. */
    protected ?string $auditAction = null;

    protected ?User $auditActor = null;

    /** Registra el próximo cambio con otra acción y autor (ej. password_reset hecho por el propio usuario). */
    public function auditAs(string $action, ?User $actor = null): static
    {
        $this->auditAction = $action;
        $this->auditActor = $actor;

        return $this;
    }

    protected static function bootAuditable(): void
    {
        static::created(function ($model) {
            AuditLog::record($model, 'created', null, Arr::except($model->getAttributes(), static::$auditExcluded));
        });

        static::updated(function ($model) {
            // se usan una sola vez, aunque no haya nada que registrar
            [$action, $actor] = [$model->auditAction ?? 'updated', $model->auditActor];
            $model->auditAction = $model->auditActor = null;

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

            AuditLog::record($model, $action, $before, $after, $relevant, $actor);
        });

        static::deleted(function ($model) {
            AuditLog::record($model, 'deleted', Arr::except($model->getAttributes(), static::$auditExcluded), null);
        });
    }
}
