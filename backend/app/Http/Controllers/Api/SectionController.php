<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Section;
use Illuminate\Http\JsonResponse;

/** Secciones */
class SectionController extends Controller
{
    /** Lista las secciones disponibles para asignar a perfiles. */
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => Section::orderBy('name')->get(['key', 'name']),
        ]);
    }
}
