<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected static function booted(): void
    {
        static::creating(function (User $user): void {
            if ($user->evaluation_points === null) {
                $user->evaluation_points = 5;
            }
            if ($user->reserved_evaluation_points === null) {
                $user->reserved_evaluation_points = 0;
            }
        });
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'role', 'level', 'xp', 'coins', 'evaluation_points', 'plan', 'profile_pic',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $appends = ['available_evaluation_points'];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'evaluation_points' => 'integer',
            'reserved_evaluation_points' => 'integer',
            'xp' => 'integer',
            'coins' => 'integer',
        ];
    }

    public function getAvailableEvaluationPointsAttribute(): int
    {
        return max(0, (int) $this->evaluation_points - (int) $this->reserved_evaluation_points);
    }

    public function challenges() { return $this->hasMany(Challenge::class); }
    public function appointments() { return $this->hasMany(Appointment::class); }
    public function evaluations() { return $this->hasMany(Appointment::class, 'evaluator_id'); }
    public function submissions() { return $this->hasMany(ChallengeSubmission::class); }
    public function evaluationSlots() { return $this->hasMany(EvaluationSlot::class, 'evaluator_id'); }
    public function shopItems() { return $this->belongsToMany(ShopItem::class, 'user_shop_items')->withPivot('is_equipped')->withTimestamps(); }
}
