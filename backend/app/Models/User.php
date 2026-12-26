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
        'subscription_status', 'stripe_customer_id', 'stripe_subscription_id',
        'stripe_checkout_session_id', 'subscription_ends_at', 'subscription_cancel_at_period_end',
        'stripe_subscription_event_created_at',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
        'stripe_customer_id',
        'stripe_subscription_id',
        'stripe_checkout_session_id',
        'stripe_subscription_event_created_at',
    ];

    protected $appends = ['available_evaluation_points', 'has_stripe_customer', 'has_premium_access'];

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
            'subscription_ends_at' => 'datetime',
            'subscription_cancel_at_period_end' => 'boolean',
        ];
    }

    public function getAvailableEvaluationPointsAttribute(): int
    {
        return max(0, (int) $this->evaluation_points - (int) $this->reserved_evaluation_points);
    }

    public function hasPremiumAccess(): bool
    {
        return $this->plan === 'premium'
            && in_array($this->subscription_status, ['active', 'trialing'], true)
            && ($this->subscription_ends_at === null || $this->subscription_ends_at->isFuture());
    }

    public function getHasStripeCustomerAttribute(): bool
    {
        return is_string($this->stripe_customer_id) && $this->stripe_customer_id !== '';
    }

    public function getHasPremiumAccessAttribute(): bool
    {
        return $this->hasPremiumAccess();
    }

    public function challenges() { return $this->hasMany(Challenge::class); }
    public function appointments() { return $this->hasMany(Appointment::class); }
    public function evaluations() { return $this->hasMany(Appointment::class, 'evaluator_id'); }
    public function submissions() { return $this->hasMany(ChallengeSubmission::class); }
    public function evaluationSlots() { return $this->hasMany(EvaluationSlot::class, 'evaluator_id'); }
    public function shopItems() { return $this->belongsToMany(ShopItem::class, 'user_shop_items')->withPivot('is_equipped')->withTimestamps(); }
}
