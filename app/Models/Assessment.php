<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Assessment extends Model { protected $fillable=['episode_id','period_id','visit_id','user_id','type','assessment_date','subjective','objective','medical_diagnosis','functional_diagnosis','goal','clinical_conclusion','next_plan','signed_at']; protected function casts(): array { return ['assessment_date'=>'date','signed_at'=>'datetime']; } public function results(){return $this->hasMany(FunctionTestResult::class);} public function user(){return $this->belongsTo(User::class);} public function visit(){return $this->belongsTo(Visit::class);} }
