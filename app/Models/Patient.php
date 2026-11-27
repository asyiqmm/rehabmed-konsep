<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Patient extends Model { protected $fillable=['medical_record_no','nik','name','birth_date','gender','phone','address','insurance_type','bpjs_card_no']; protected function casts(): array { return ['birth_date'=>'date']; } public function episodes(){return $this->hasMany(Episode::class);} public function visits(){return $this->hasMany(Visit::class);} }
