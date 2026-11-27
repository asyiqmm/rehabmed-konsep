<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Period extends Model
{
    protected $fillable = [
        'episode_id',
        'period_number',
        'start_date',
        'planned_end_date',
        'actual_end_date',
        'status',
        'decision',
        'decision_notes',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'planned_end_date' => 'date',
            'actual_end_date' => 'date',
        ];
    }

    public function episode()
    {
        return $this->belongsTo(Episode::class);
    }

    public function protocols()
    {
        return $this->hasMany(Protocol::class);
    }

    public function sessions()
    {
        return $this->hasMany(TherapySession::class);
    }

    public function assessments()
    {
        return $this->hasMany(Assessment::class);
    }

    public function getPresentSessionsCountAttribute(): int
    {
        return $this->sessions->where('attendance_status', 'present')->count();
    }

    public function getAbsentSessionsCountAttribute(): int
    {
        return $this->sessions->whereIn('attendance_status', ['absent', 'rescheduled'])->count();
    }

    public function getReassessmentsCountAttribute(): int
    {
        return $this->assessments->whereIn('type', ['reassessment', 'final'])->count();
    }

    /**
     * Dual-Trigger Reassessment Alert (BPJS & Clinical Standard):
     * Jalur 1 (Sesi Riil Hadir):
     *   - Sesi hadir >= 8 -> Wajib Reasesmen ke-2 (kuota siklus 8 sesi penuh)
     *   - Sesi hadir >= 4 -> Jadwal Reasesmen ke-1 (evaluasi 2 minggu) jika belum pernah reasesmen
     * Jalur 2 (Waktu Kalender):
     *   - Lewat planned_end_date atau >= 25 hari berjalan -> Peringatan batas siklus 30 hari
     */
    public function getReassessmentAlertAttribute(): ?array
    {
        if ($this->status !== 'active') {
            return null;
        }

        $present = $this->present_sessions_count;
        $reassessments = $this->reassessments_count;
        $today = today();
        $daysElapsed = (int) $this->start_date->diffInDays($today);
        $isOverdue = $today->gt($this->planned_end_date);

        // Kasus 1: Sesi hadir sudah >= 8 (Siklus 8 sesi penuh)
        if ($present >= 8) {
            if ($reassessments < 2) {
                return [
                    'level' => 'danger',
                    'title' => 'Wajib Reasesmen Tahap 2 (Kuota 8 Sesi Penuh)',
                    'badge' => "{$present}/8 Sesi Hadir",
                    'message' => "Pasien telah menyelesaikan {$present} sesi hadir (kuota maksimal siklus BPJS tercapai). Wajib dilakukan Reasesmen ke-2 oleh Dokter Sp.KFR dan penetapan Keputusan Periode sebelum membuka periode berikutnya.",
                    'action_type' => 'reassessment',
                ];
            }
            if (empty($this->decision)) {
                return [
                    'level' => 'warning',
                    'title' => 'Siklus Terapi Selesai - Menunggu Keputusan Periode',
                    'badge' => 'Keputusan Tertunda',
                    'message' => "Reasesmen telah dicatat untuk 8 sesi ini. Dokter Sp.KFR perlu menyimpan Keputusan Akhir Periode (Lanjut ke Periode Berikutnya / Selesai / Rujuk Balik).",
                    'action_type' => 'decision',
                ];
            }
        }

        // Kasus 2: Sesi hadir sudah >= 4 (Evaluasi 2 minggu) tapi belum pernah reasesmen
        if ($present >= 4 && $reassessments < 1) {
            return [
                'level' => 'warning',
                'title' => 'Jadwal Reasesmen Tahap 1 (Evaluasi 4 Sesi)',
                'badge' => "{$present}/8 Sesi Hadir",
                'message' => "Pasien telah menyelesaikan {$present} sesi hadir (siklus 2 minggu tercapai). Dianjurkan Reasesmen berkala ke-1 oleh Dokter Sp.KFR untuk evaluasi respons terapi.",
                'action_type' => 'reassessment',
            ];
        }

        // Kasus 3: Waktu kalender sudah melewati rencana selesai atau >= 25 hari
        if ($isOverdue || $daysElapsed >= 25) {
            return [
                'level' => $isOverdue ? 'danger' : 'warning',
                'title' => $isOverdue ? 'Masa Siklus 1 Bulan Habis (Overdue)' : 'Mendekati Batas Siklus 30 Hari BPJS',
                'badge' => $isOverdue ? 'Lewat Batas Waktu' : "Hari ke-{$daysElapsed}",
                'message' => "Periode ini telah berjalan {$daysElapsed} hari (terencana s/d {$this->planned_end_date->format('d/m/Y')}) dengan {$present} sesi hadir tercatat. Segera jadwalkan evaluasi dokter Sp.KFR agar klaim BPJS tidak kedaluwarsa.",
                'action_type' => 'reassessment',
            ];
        }

        return null;
    }
}
