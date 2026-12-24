<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EvaluationSlot extends Model
{
    protected $hidden = ['google_meet_link'];

    protected $fillable = ['evaluator_id', 'start_date', 'end_date', 'status', 'google_meet_link'];

    protected function casts(): array
    {
        return ['start_date' => 'datetime', 'end_date' => 'datetime'];
    }

    public function evaluator()
    {
        return $this->belongsTo(User::class, 'evaluator_id');
    }

    public function appointment()
    {
        return $this->hasMany(Appointment::class);
    }
}
