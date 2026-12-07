<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Middleware section:<clave>: 403 si ningún perfil del usuario tiene la sección. */
class EnsureSectionAccess
{
    public function handle(Request $request, Closure $next, string $section): Response
    {
        if (! in_array($section, $request->user()?->sectionKeys() ?? [], true)) {
            return response()->json(['message' => 'No tienes acceso a esta sección.'], 403);
        }

        return $next($request);
    }
}
