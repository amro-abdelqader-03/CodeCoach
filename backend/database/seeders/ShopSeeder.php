<?php

namespace Database\Seeders;

use App\Models\ShopItem;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class ShopSeeder extends Seeder
{
    public function run(): void
    {
        $items = [
            ['name' => 'Pixel Perfect Sticker', 'type' => 'sticker', 'currency' => 'coins', 'price' => 150, 'colors' => ['#2563eb', '#67e8f9']],
            ['name' => 'Code Cat Sticker', 'type' => 'sticker', 'currency' => 'coins', 'price' => 250, 'colors' => ['#7c3aed', '#fb7185']],
            ['name' => 'Focus Mode Sticker', 'type' => 'sticker', 'currency' => 'xp', 'price' => 300, 'colors' => ['#0e7490', '#78ffd6']],
            ['name' => 'Accessibility Ally Sticker', 'type' => 'sticker', 'currency' => 'xp', 'price' => 450, 'colors' => ['#ea580c', '#facc15']],
            ['name' => 'Night Owl Avatar', 'type' => 'avatar', 'currency' => 'coins', 'price' => 700, 'colors' => ['#312e81', '#818cf8']],
            ['name' => 'Layout Architect Avatar', 'type' => 'avatar', 'currency' => 'coins', 'price' => 1000, 'colors' => ['#166534', '#6ee7b7']],
            ['name' => 'Frontend Mentor Avatar', 'type' => 'avatar', 'currency' => 'xp', 'price' => 900, 'colors' => ['#be185d', '#f9a8d4']],
            ['name' => 'Pixel Artisan Avatar', 'type' => 'avatar', 'currency' => 'xp', 'price' => 1500, 'colors' => ['#0369a1', '#7dd3fc']],
            ['name' => 'Midnight Blue Theme', 'type' => 'theme', 'currency' => 'coins', 'price' => 500, 'colors' => ['#101827', '#67e8f9']],
            ['name' => 'Forest Focus Theme', 'type' => 'theme', 'currency' => 'xp', 'price' => 750, 'colors' => ['#10251c', '#78ffd6']],
        ];

        foreach ($items as $item) {
            $path = 'shop/'.Str::slug($item['name']).'.svg';
            if (! Storage::disk('public')->put($path, $this->image($item))) {
                throw new RuntimeException("Could not write the seeded shop image [{$path}].");
            }

            ShopItem::updateOrCreate(
                ['name' => $item['name']],
                [
                    'type' => $item['type'],
                    'image' => $path,
                    'description' => match ($item['type']) {
                        'theme' => 'A custom color palette for your learning workspace.',
                        'avatar' => 'A profile avatar earned with your learning rewards.',
                        default => 'A sticker to show on your learner profile.',
                    },
                    'theme_config' => $item['type'] === 'theme'
                        ? ['background' => $item['colors'][0], 'accent' => $item['colors'][1], 'surface' => '#172235']
                        : null,
                    'currency' => $item['currency'], 'price' => $item['price'], 'is_active' => $item['name'] !== 'Forest Focus Theme',
                ],
            );
        }

        $users = User::query()->whereIn('email', UserSeeder::learnerEmails())->orderBy('email')->get()->values();
        $items = ShopItem::query()->where('is_active', true)->orderBy('id')->get();

        foreach ($users as $index => $user) {
            $affordableItems = $items->filter(fn (ShopItem $item): bool => (int) ($item->currency === 'coins' ? $user->coins : $user->xp) >= (int) $item->price)->values();
            if ($index % 4 === 0 && $affordableItems->isNotEmpty()) {
                $item = $affordableItems[$index % $affordableItems->count()];
                DB::table('user_shop_items')->updateOrInsert(
                    ['user_id' => $user->id, 'shop_item_id' => $item->id],
                    ['is_equipped' => $item->type === 'avatar', 'created_at' => $user->created_at, 'updated_at' => now()],
                );
            }
        }
    }

    /** @param array{name: string, type: string, currency: string, price: int, colors: array{string, string}} $item */
    private function image(array $item): string
    {
        $name = htmlspecialchars($item['name'], ENT_QUOTES | ENT_XML1, 'UTF-8');
        [$start, $end] = $item['colors'];
        $currency = strtoupper($item['currency']);
        $type = strtoupper($item['type']);

        return <<<SVG
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" role="img" aria-label="{$name}">
  <defs><linearGradient id="background" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{$start}"/><stop offset="1" stop-color="{$end}"/></linearGradient></defs>
  <rect width="640" height="400" rx="32" fill="#101827"/>
  <circle cx="520" cy="76" r="150" fill="url(#background)" opacity=".9"/><circle cx="120" cy="360" r="170" fill="url(#background)" opacity=".25"/>
  <rect x="32" y="32" width="576" height="336" rx="26" fill="#172235" fill-opacity=".7" stroke="#fff" stroke-opacity=".18"/>
  <text x="320" y="168" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-size="32" font-weight="700">{$name}</text>
  <text x="320" y="222" text-anchor="middle" fill="#c2c6d6" font-family="Arial,sans-serif" font-size="16" letter-spacing="3">SMART COACH · {$type}</text>
  <rect x="240" y="264" width="160" height="42" rx="21" fill="url(#background)"/><text x="320" y="291" text-anchor="middle" fill="#101827" font-family="Arial,sans-serif" font-size="16" font-weight="700">{$item['price']} {$currency}</text>
</svg>
SVG;
    }
}
