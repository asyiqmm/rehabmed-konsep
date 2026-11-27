<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Protocol extends Model { protected $fillable=['period_id','created_by','version','therapy_program','frequency_per_week','duration_weeks','start_date','planned_end_date','status','change_reason','referring_doctor_notified_at']; protected function casts(): array { return ['start_date'=>'date','planned_end_date'=>'date','referring_doctor_notified_at'=>'datetime']; } }
