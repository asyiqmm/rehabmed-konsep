<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Episode extends Model { protected $fillable=['patient_id','referral_no','sep_no','referring_doctor','rehab_doctor_id','start_date','end_date','status','primary_diagnosis','functional_diagnosis','notes']; protected function casts(): array { return ['start_date'=>'date','end_date'=>'date']; } public function patient(){return $this->belongsTo(Patient::class);} public function periods(){return $this->hasMany(Period::class);} public function assessments(){return $this->hasMany(Assessment::class);} public function visits(){return $this->hasMany(Visit::class);} }
