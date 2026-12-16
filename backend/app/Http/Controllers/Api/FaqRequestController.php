<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FaqRequest;
use App\Models\Role;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class FaqRequestController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user('sanctum')?->loadMissing('role');

        $query = FaqRequest::with('answeredBy:id,name,staff_id')->latest();

        if ($user && $user->hasRole(Role::ADMIN)) {
            if ($status = $request->query('status')) {
                $query->where('status', strtoupper($status));
            }
        } elseif ($user) {
            $query->where(function ($sub) use ($user) {
                $sub->where('status', 'PUBLISHED')
                    ->orWhere('user_id', $user->id);
            });
        } else {
            $query->where('status', 'PUBLISHED');
        }

        return response()->json([
            'requests' => $query->get(),
            'updated_at' => now()->toIso8601String(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user('sanctum')?->loadMissing('role');

        $validated = $request->validate([
            'requester_name' => [$user ? 'nullable' : 'required', 'string', 'max:120'],
            'requester_email' => [$user ? 'nullable' : 'required', 'email', 'max:160'],
            'category' => ['required', 'string', 'max:60'],
            'question' => ['required', 'string', 'min:8', 'max:1000'],
        ]);

        $faq = FaqRequest::create([
            'request_code' => 'FAQ-' . now()->format('Y') . '-' . strtoupper(Str::random(4)),
            'user_id' => $user?->id,
            'requester_name' => $user?->name ?? $validated['requester_name'],
            'requester_email' => $user?->email ?? $validated['requester_email'],
            'portal_role' => $user?->role?->slug ?? 'guest',
            'category' => $validated['category'],
            'question' => $validated['question'],
            'status' => 'OPEN',
        ]);

        return response()->json([
            'message' => "FAQ request {$faq->request_code} submitted for admin review.",
            'request' => $faq,
        ], 201);
    }

    public function update(Request $request, FaqRequest $faqRequest): JsonResponse
    {
        $admin = $request->user();

        $validated = $request->validate([
            'status' => ['required', Rule::in(['OPEN', 'ANSWERED', 'PUBLISHED'])],
            'admin_answer' => ['nullable', 'string', 'max:1500'],
        ]);

        $faqRequest->status = $validated['status'];
        if (array_key_exists('admin_answer', $validated)) {
            $faqRequest->admin_answer = $validated['admin_answer'];
        }
        $faqRequest->answered_by_user_id = $admin->id;
        $faqRequest->save();

        return response()->json([
            'message' => "FAQ request {$faqRequest->request_code} updated to {$faqRequest->status}.",
            'request' => $faqRequest->fresh('answeredBy:id,name,staff_id'),
        ]);
    }
}
