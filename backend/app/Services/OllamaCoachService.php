<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

class OllamaCoachService
{
    public function reply(array $history, string $message): string
    {
        $messages = [[
            'role' => 'system',
            'content' => 'You are Smart Coach, a patient frontend development tutor. Help the learner reason through HTML, CSS, JavaScript, responsive design, accessibility, and debugging. Give practical steps and short code examples when useful. Ask a focused question when the request is unclear. Do not claim to run or inspect code you have not received.',
        ]];

        foreach ($history as $turn) {
            $messages[] = ['role' => $turn['role'], 'content' => $turn['content']];
        }
        $messages[] = ['role' => 'user', 'content' => $message];

        $endpoint = rtrim((string) config('services.ollama.url', 'http://127.0.0.1:11434'), '/').'/api/chat';

        try {
            $response = Http::acceptJson()
                ->timeout(120)
                ->connectTimeout(5)
                ->post($endpoint, [
                    'model' => config('services.ollama.model', 'qwen2.5:7b'),
                    'stream' => false,
                    'messages' => $messages,
                ]);
        } catch (Throwable $exception) {
            throw new RuntimeException('The local Ollama coach is unavailable. Start Ollama and try again.', 0, $exception);
        }

        if (! $response->successful()) {
            throw new RuntimeException('Ollama could not answer right now (HTTP '.$response->status().').');
        }

        $content = $response->json('message.content');
        if (! is_string($content) || trim($content) === '') {
            throw new RuntimeException('Ollama returned an empty reply. Please try again.');
        }

        return trim($content);
    }
}
