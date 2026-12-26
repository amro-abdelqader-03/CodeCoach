<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public const EMAIL_DOMAIN = 'learners.smartcoach.test';
    public const DEFAULT_PASSWORD = 'SmartCoach-Learner-2026!';

    public function run(): void
    {
        $firstNames = ['Avery', 'Jordan', 'Morgan', 'Riley', 'Casey', 'Taylor', 'Cameron', 'Quinn', 'Parker', 'Reese', 'Rowan', 'Emerson', 'Skyler', 'Finley', 'Hayden', 'Dakota', 'Sage', 'Jamie', 'Robin', 'Kendall'];
        $lastNames = ['Bennett', 'Carter', 'Diaz', 'Ellis', 'Foster'];
        $password = Hash::make(self::DEFAULT_PASSWORD);

        foreach ($firstNames as $firstIndex => $firstName) {
            foreach ($lastNames as $lastIndex => $lastName) {
                $number = ($firstIndex * count($lastNames)) + $lastIndex + 1;
                $sequence = str_pad((string) $number, 3, '0', STR_PAD_LEFT);
                $xp = [0, 45, 120, 260, 430, 680, 940, 1280, 1760, 2240][$number % 10];
                User::updateOrCreate(
                    ['email' => "learner{$sequence}@".self::EMAIL_DOMAIN],
                    [
                        'name' => "{$firstName} {$lastName}",
                        'password' => $password,
                        'role' => 'user',
                        'level' => 1 + intdiv($xp, 100),
                        'xp' => $xp,
                        'coins' => 250 + (($number * 73) % 1850),
                        'evaluation_points' => 5,
                        'reserved_evaluation_points' => 0,
                        'plan' => $number % 12 === 0 ? 'premium' : 'free',
                        'profile_pic' => null,
                        'email_verified_at' => now()->subDays(100 + (($number * 13) % 700)),
                        'created_at' => now()->subDays(30 + (($number * 19) % 800)),
                    ],
                );
            }
        }

        User::firstOrCreate(
            ['email' => env('ADMIN_EMAIL', 'admin@smartcoach.local')],
            [
                'name' => env('ADMIN_NAME', 'SmartCoach Administrator'),
                'password' => Hash::make(env('ADMIN_PASSWORD', 'admin')),
                'role' => 'admin', 'plan' => 'admin', 'level' => 1, 'xp' => 0,
                'coins' => 0, 'evaluation_points' => 5, 'reserved_evaluation_points' => 0,
            ],
        );
    }

    /** @return list<string> */
    public static function learnerEmails(): array
    {
        return array_map(fn (int $number): string => 'learner'.str_pad((string) $number, 3, '0', STR_PAD_LEFT).'@'.self::EMAIL_DOMAIN, range(1, 100));
    }
}
