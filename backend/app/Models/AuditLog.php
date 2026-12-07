<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model as EloquentModel;
use MongoDB\Laravel\Eloquent\Model;

/** Bitácora: estado anterior y actual de cada documento modificado. */
class AuditLog extends Model
{
    public const UPDATED_AT = null;

    protected $connection = 'mongodb';

    protected $table = 'audit_logs';

    protected $fillable = [
        'model', 'model_id', 'model_code', 'action',
        'before', 'after', 'changed_fields', 'user_id', 'user_name',
    ];

    /** Guarda un registro; el autor es el usuario del token, salvo que se indique otro. */
    public static function record(
        EloquentModel $model,
        string $action,
        ?array $before,
        ?array $after,
        array $changed = [],
        ?User $actor = null,
    ): void {
        $user = $actor ?? auth('sanctum')->user();

        static::create([
            'model' => class_basename($model),
            'model_id' => (string) $model->getKey(),
            'model_code' => $model->code ?? null,
            'action' => $action,
            'before' => $before,
            'after' => $after,
            'changed_fields' => array_values($changed),
            'user_id' => $user ? (string) $user->getAuthIdentifier() : null,
            'user_name' => $user?->name,
        ]);
    }
}
