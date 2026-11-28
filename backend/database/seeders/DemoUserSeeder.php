<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoUserSeeder extends Seeder
{
    public function run(): void
    {
        $password = Hash::make('password');

        foreach (range(1, 100) as $number) {
            $sequence = str_pad((string) $number, 3, '0', STR_PAD_LEFT);

            User::firstOrCreate(
                ['email' => "learner{$sequence}@smartcoach.test"],
                [
                    'name' => "Learner {$sequence}",
                    'password' => $password,
                    'role' => 'user',
                    'level' => 1,
                    'xp' => 0,
                    'coins' => 0,
                    'evaluation_points' => 5,
                    'plan' => 'free',
                ],
            );
        }
    }
}
