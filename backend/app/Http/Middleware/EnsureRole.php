<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureRole
{
    /**
     * Enforce that the authenticated user is active and belongs to one of the allowed roles.
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'message' => 'Authentication is required to access this resource.',
            ], 401);
        }

        if (! $user->is_active) {
            return response()->json([
                'message' => 'This account is currently deactivated. Contact campus administration.',
            ], 403);
        }

        $user->loadMissing('role');

        if (! $user->hasRole(...$roles)) {
            return response()->json([
                'message' => 'You do not have permission to perform this action.',
                'required_roles' => $roles,
            ], 403);
        }

        return $next($request);
    }
}
