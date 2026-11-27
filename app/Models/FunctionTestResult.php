<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class FunctionTestResult extends Model { protected $fillable=['assessment_id','instrument_name','parameter_name','numeric_value','text_value','unit','interpretation']; public function assessment(){return $this->belongsTo(Assessment::class);} }
