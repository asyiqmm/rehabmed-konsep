<?php

namespace Database\Seeders;

use App\Models\{Assessment, Episode, FunctionTestResult, Patient, Period, Protocol, TherapySession, User, Visit};
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Akun Pengguna Default (Password semua akun: RehabMed#2026)
        $admin = User::updateOrCreate(
            ['email' => 'admin@rehabmed.local'],
            ['name' => 'Administrator', 'password' => Hash::make('RehabMed#2026'), 'role' => 'admin', 'is_active' => true]
        );

        $dokter = User::updateOrCreate(
            ['email' => 'dokter@rehabmed.local'],
            ['name' => 'dr. Sp.KFR, Sp.KFR', 'password' => Hash::make('RehabMed#2026'), 'role' => 'doctor', 'is_active' => true]
        );

        $terapis = User::updateOrCreate(
            ['email' => 'terapis@rehabmed.local'],
            ['name' => 'Fisioterapis Ahli', 'password' => Hash::make('RehabMed#2026'), 'role' => 'therapist', 'is_active' => true]
        );

        $pendaftaran = User::updateOrCreate(
            ['email' => 'pendaftaran@rehabmed.local'],
            ['name' => 'Petugas Pendaftaran', 'password' => Hash::make('RehabMed#2026'), 'role' => 'registration', 'is_active' => true]
        );

        $verifikator = User::updateOrCreate(
            ['email' => 'verifikator@rehabmed.local'],
            ['name' => 'Verifikator Klaim', 'password' => Hash::make('RehabMed#2026'), 'role' => 'verifier', 'is_active' => true]
        );

        // 2. Pasien Demo
        $pasien = Patient::firstOrCreate(
            ['medical_record_no' => 'RM-2026-001'],
            [
                'nik' => '3201011234560001',
                'name' => 'Tn. Budi Santoso',
                'gender' => 'L',
                'birth_date' => '1968-05-14',
                'phone' => '081234567890',
                'address' => 'Jl. Kesehatan No. 12, Kota',
                'insurance_type' => 'BPJS',
                'bpjs_card_no' => '0001234567890',
            ]
        );

        // 3. Referensi Kunjungan Pertama SIMGOS
        $visit = Visit::firstOrCreate(
            ['registration_no' => '2611010001'],
            [
                'patient_id' => $pasien->id,
                'visit_no' => 'KJ-261101-001',
                'sep_no' => '0123R0011126V000001',
                'visit_date' => '2026-11-01',
                'unit_name' => 'Poli Rehab Medik',
                'notes' => 'Konsul rujukan dari Poli Saraf (Post Stroke Iskemik)',
            ]
        );

        // 4. Episode & Periode 1
        $episode = Episode::firstOrCreate(
            ['patient_id' => $pasien->id, 'primary_diagnosis' => 'Post Stroke Iskemik Kronik (Hemiparese Dextra)'],
            [
                'start_date' => '2026-11-01',
                'status' => 'active',
                'functional_diagnosis' => 'Gangguan ambulasi, penurunan kekuatan motorik ekstremitas dextra, keterbatasan AKS',
                'notes' => 'Pasien rujukan internal Poli Saraf, target perbaikan pola jalan dan kemandirian AKS.',
                'sep_no' => $visit->sep_no,
            ]
        );

        $visit->update(['episode_id' => $episode->id]);

        $period = Period::firstOrCreate(
            ['episode_id' => $episode->id, 'period_number' => 1],
            [
                'start_date' => '2026-11-01',
                'planned_end_date' => '2026-11-28',
                'status' => 'active',
            ]
        );

        // 5. Asesmen Awal KFR
        $assessment = Assessment::firstOrCreate(
            ['episode_id' => $episode->id, 'type' => 'initial'],
            [
                'period_id' => $period->id,
                'visit_id' => $visit->id,
                'user_id' => $dokter->id,
                'assessment_date' => '2026-11-01',
                'subjective' => 'Kelemahan anggota gerak sisi kanan sejak 2 bulan lalu, jalan diseret, tangan kanan sulit menggenggam.',
                'objective' => 'Kesadaran compos mentis, TD 130/85, motorik ekstremitas atas D 3/5, ekstremitas bawah D 3/5.',
                'medical_diagnosis' => 'Post Stroke Iskemik Kronik',
                'functional_diagnosis' => 'Hemiparese Dextra, gangguan ambulasi',
                'goal' => 'Meningkatkan kekuatan motorik menjadi 4/5, latihan transfer & jalan mandiri dengan walker/tripod.',
                'clinical_conclusion' => 'Indikasi fisioterapi latihan penguatan dan reedukasi gaya jalan 2x seminggu.',
                'next_plan' => 'Fisioterapi 8 sesi di Periode 1. Evaluasi ulang reasesmen di sesi ke-4 dan ke-8.',
                'signed_at' => now(),
            ]
        );

        FunctionTestResult::firstOrCreate(
            ['assessment_id' => $assessment->id, 'instrument_name' => 'Barthel Index'],
            ['parameter_name' => 'Skor Total AKS', 'numeric_value' => 60.00, 'unit' => 'Poin', 'interpretation' => 'Ketergantungan sedang']
        );

        FunctionTestResult::firstOrCreate(
            ['assessment_id' => $assessment->id, 'instrument_name' => 'Manual Muscle Testing (MMT)'],
            ['parameter_name' => 'Ekstremitas Dextra', 'text_value' => 'Nilai 3 (Mampu melawan gravitasi)', 'interpretation' => 'Paresis sedang']
        );

        // 6. Protokol Terapi Periode 1
        Protocol::firstOrCreate(
            ['period_id' => $period->id, 'version' => 1],
            [
                'created_by' => $dokter->id,
                'therapy_program' => 'Infrared radiation (IRR) shoulder dextra + Electrical Stimulation (ES) dorsofleksi ankle + Latihan penguatan fungsional & latihan jalan bertahap.',
                'frequency_per_week' => 2,
                'duration_weeks' => 4,
                'start_date' => '2026-11-01',
                'planned_end_date' => '2026-11-28',
                'status' => 'active',
            ]
        );
    }
}
