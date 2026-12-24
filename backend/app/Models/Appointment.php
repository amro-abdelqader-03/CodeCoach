<?php
namespace App\Models;

use Illuminate\Support\Carbon;
use Illuminate\Database\Eloquent\Model;

class Appointment extends Model
{
    protected $hidden = ['google_meet_link'];

    protected $fillable = [
        'start_date', 'end_date', 'evaluator_id', 'user_id', 'submission_id', 'challenge_id',
        'evaluation_slot_id', 'status', 'human_score', 'feedback', 'completed_at',
        'human_criteria', 'evaluation_point_status', 'cancelled_by_id', 'cancelled_at', 'google_meet_link', 'meeting_notified_at',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'datetime',
            'end_date' => 'datetime',
            'completed_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'human_criteria' => 'array',
            'meeting_notified_at' => 'datetime',
        ];
    }

    public static function humanEvaluationCriteria(): array
    {
        return [
            'All challenge tasks are represented in the submission.',
            'The core requirements for each task are implemented.',
            'The page structure follows the challenge brief.',
            'The visual hierarchy is clear and consistent.',
            'The layout adapts to the required screen sizes.',
            'Spacing, typography, and colors are applied consistently.',
            'Interactive elements behave as described.',
            'Semantic HTML and accessibility basics are considered.',
            'The source is organized and maintainable.',
            'The submitted work is complete and ready to share.',
        ];
    }

    public function evaluator()
    {
        return $this->belongsTo(User::class, 'evaluator_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function canceler()
    {
        return $this->belongsTo(User::class, 'cancelled_by_id');
    }

    public function challenge()
    {
        return $this->belongsTo(Challenge::class);
    }

    public function submission()
    {
        return $this->belongsTo(ChallengeSubmission::class);
    }

    public function slot()
    {
        return $this->belongsTo(EvaluationSlot::class, 'evaluation_slot_id');
    }

    public function canBeCancelledAt(?Carbon $time = null): bool
    {
        if ($this->status !== 'booked') {
            return false;
        }

        $time ??= now();

        return $time->lessThanOrEqualTo($this->start_date->copy()->subMinutes(15))
            || $time->greaterThanOrEqualTo($this->start_date->copy()->addMinutes(15));
    }

    public function canOpenEvaluationSheetAt(?Carbon $time = null): bool
    {
        return $this->status === 'booked' && ($time ?? now())->greaterThanOrEqualTo($this->start_date);
    }
}
