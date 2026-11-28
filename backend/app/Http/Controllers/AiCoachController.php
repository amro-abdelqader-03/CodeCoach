<?php

namespace App\Http\Controllers;

use App\Services\OllamaCoachService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class AiCoachController extends Controller
{
    public function __invoke(Request $request, OllamaCoachService $coach): JsonResponse
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'max:4000'],
            'history' => ['sometimes', 'array', 'max:12'],
            'history.*.role' => ['required', 'in:user,assistant'],
            'history.*.content' => ['required', 'string', 'max:4000'],
        ]);
        $history = collect($data['history'] ?? [])
            ->map(fn (array $turn): array => [
                'role' => $turn['role'],
                'content' => trim($turn['content']),
            ])
            ->filter(fn (array $turn): bool => $turn['content'] !== '')
            ->values()
            ->all();

        try {
            return response()->json(['reply' => $coach->reply($history, trim($data['message']))]);
        } catch (RuntimeException $exception) {
            return response()->json(['message' => $exception->getMessage()], 503);
        }
    }
}
