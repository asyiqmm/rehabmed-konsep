<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Visit extends Model
{
    protected $fillable = [
        'patient_id',
        'episode_id',
        'registration_no',
        'visit_no',
        'sep_no',
        'visit_date',
        'unit_name',
        'notes',
    ];

    protected function casts(): array
    {
        return ['visit_date' => 'date'];
    }

    public function patient()
    {
        return $this->belongsTo(Patient::class);
    }

    public function episode()
    {
        return $this->belongsTo(Episode::class);
    }

    public function assessments()
    {
        return $this->hasMany(Assessment::class);
    }

    public function sessions()
    {
        return $this->hasMany(TherapySession::class);
    }
}
