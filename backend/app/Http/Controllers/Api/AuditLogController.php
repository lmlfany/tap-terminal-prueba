<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AuditLogResource;
use App\Models\AuditLog;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/** Bitacora*/
class AuditLogController extends Controller
{
    /** Lista la bitácora. Filtros opcionales: ?model=Product&model_id=... */
    public function index(Request $request): AnonymousResourceCollection
    {
        $logs = AuditLog::query()
            ->when($request->model, fn ($q, $v) => $q->where('model', $v))
            ->when($request->model_id, fn ($q, $v) => $q->where('model_id', $v))
            ->orderByDesc('created_at')
            ->paginate(50);

        return AuditLogResource::collection($logs);
    }
}
