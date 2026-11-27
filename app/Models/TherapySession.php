<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class TherapySession extends Model { public function therapist(){return $this->belongsTo(User::class,'therapist_id');} public function visit(){return $this->belongsTo(Visit::class);} protected $fillable=['period_id','protocol_id','visit_id','therapist_id','session_date','session_number','attendance_status','before_condition','therapy_action','after_condition','doctor_supervision','doctor_verifier_id','verified_at','notes']; protected function casts(): array { return ['session_date'=>'date','verified_at'=>'datetime','doctor_supervision'=>'boolean']; } }
