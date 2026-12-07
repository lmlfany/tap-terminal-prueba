<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Tabla de bitacora*/
class AuditLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'model' => $this->model,
            'model_id' => $this->model_id,
            'model_code' => $this->model_code,
            'action' => $this->action,
            'changed_fields' => $this->changed_fields,
            'before' => $this->before,
            'after' => $this->after,
            'user' => $this->user_name,
            'created_at' => $this->created_at?->format('d/m/Y H:i'),
        ];
    }
}
