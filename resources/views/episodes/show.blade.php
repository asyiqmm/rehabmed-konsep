@extends('layouts.app')
@section('title', 'Detail Episode')
@section('content')
<div class="pagehead">
    <div>
        <h1>{{ $episode->patient->name }}</h1>
        <div class="muted">RM {{ $episode->patient->medical_record_no }} · Episode #{{ $episode->id }} · {{ strtoupper($episode->status) }}</div>
    </div>
    <div class="actions">
        <a class="btn secondary" href="{{ route('episodes.index') }}">Daftar episode</a>
        @if(in_array(auth()->user()->role, ['admin', 'doctor']))
            <a class="btn" href="{{ route('clinical.assessment', $episode) }}">＋ Asesmen Baru</a>
        @endif
    </div>
</div>

<div class="card">
    <div class="grid">
        <div>
            <div class="muted">Diagnosis medis</div>
            <b>{{ $episode->primary_diagnosis }}</b>
        </div>
        <div>
            <div class="muted">Diagnosis fungsional</div>
            {{ $episode->functional_diagnosis ?: '-' }}
        </div>
        <div>
            <div class="muted">Tanggal mulai</div>
            <b>{{ $episode->start_date->format('d/m/Y') }}</b>
        </div>
        <div>
            <div class="muted">Status episode</div>
            <span class="badge {{ $episode->status == 'active' ? 'green' : '' }}">{{ strtoupper($episode->status) }}</span>
        </div>
    </div>
</div>

<div class="card">
    <h2>Periode Terapi & Siklus Evaluasi</h2>
    @foreach($episode->periods as $p)
        @php
            $alert = $p->reassessment_alert;
            $present = $p->present_sessions_count;
            $absent = $p->absent_sessions_count;
            $pct = min(100, round(($present / 8) * 100));
        @endphp
        <div style="border:1px solid #cbd5e1;border-radius:12px;padding:18px;margin:16px 0;background:#ffffff;box-shadow:0 1px 4px #12243a0a">
            <div class="pagehead" style="margin-bottom:12px">
                <div>
                    <b style="font-size:16px">Periode {{ $p->period_number }}</b>
                    <span class="badge {{ $p->status == 'active' ? 'green' : '' }}">{{ strtoupper($p->status) }}</span>
                    <div class="muted">{{ $p->start_date->format('d/m/Y') }} – {{ $p->planned_end_date->format('d/m/Y') }}</div>
                </div>
                <div class="actions">
                    @if(in_array(auth()->user()->role, ['admin', 'doctor']))
                        <a class="btn small" href="{{ route('clinical.assessment', [$episode, 'period_id' => $p->id, 'type' => ($p->period_number == 1 && $p->assessments->isEmpty() ? 'initial' : 'reassessment')]) }}">
                            ＋ Asesmen Periode {{ $p->period_number }}
                        </a>
                        <a class="btn small secondary" href="{{ route('clinical.protocol', $p) }}">Protokol</a>
                    @endif
                    @if(in_array(auth()->user()->role, ['admin', 'therapist']))
                        <a class="btn small secondary" href="{{ route('clinical.session', $p) }}">Catat sesi</a>
                    @endif
                </div>
            </div>

            {{-- INDIKATOR PROGRES SESI & ATURAN BPJS --}}
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:9px;padding:12px;margin-bottom:14px">
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;margin-bottom:6px">
                    <span>
                        Progres Sesi Hadir Riil: <b style="font-size:15px;color:{{ $present >= 8 ? '#b91c1c' : ($present >= 4 ? '#b45309' : '#15803d') }}">{{ $present }} / 8 Sesi Hadir</b>
                        @if($absent > 0)
                            <span class="muted">· ({{ $absent }} sesi tidak hadir / ditunda, tidak memotong kuota)</span>
                        @endif
                    </span>
                    <span class="muted" style="font-size:12px">
                        {{ (int) $p->start_date->diffInDays(today()) }} hari berjalan / target 28 hari
                    </span>
                </div>
                <div style="width:100%;height:10px;background:#e2e8f0;border-radius:99px;overflow:hidden">
                    <div style="width:{{ $pct }}%;height:100%;background:{{ $present >= 8 ? '#dc2626' : ($present >= 4 ? '#d97706' : '#2563eb') }};border-radius:99px"></div>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-top:4px">
                    <span>Mulai</span>
                    <span>Evaluasi 1 (Sesi 4)</span>
                    <span>Evaluasi 2 / Selesai (Sesi 8)</span>
                </div>
            </div>

            {{-- BANNER PERINGATAN REMINDER REASESMEN (JIKA AKTIF) --}}
            @if($alert)
                <div class="alert" style="background:{{ $alert['level'] == 'danger' ? '#fee2e2' : ($alert['level'] == 'warning' ? '#fef3c7' : '#e0f2fe') }};color:{{ $alert['level'] == 'danger' ? '#991b1b' : ($alert['level'] == 'warning' ? '#92400e' : '#075985') }};margin-bottom:14px;border:1px solid currentColor;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
                    <div>
                        <b>⚠️ {{ $alert['title'] }}</b>
                        <div style="font-size:13px;margin-top:2px">{{ $alert['message'] }}</div>
                    </div>
                    @if($alert['action_type'] == 'reassessment' && in_array(auth()->user()->role, ['admin', 'doctor']))
                        <a class="btn small" style="background:#dc2626;color:white" href="{{ route('clinical.assessment', [$episode, 'period_id' => $p->id, 'type' => 'reassessment']) }}">
                            Input Reasesmen Sekarang
                        </a>
                    @endif
                </div>
            @endif

            {{-- 1. RIWAYAT ASESMEN PERIODE INI --}}
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:9px;padding:14px;margin-bottom:14px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                    <b style="color:var(--navy)">1. Asesmen & Evaluasi Klinis Periode {{ $p->period_number }}</b>
                    <span class="muted" style="font-size:12px">{{ $p->assessments->count() }} asesmen tercatat</span>
                </div>
                @if($p->assessments->isNotEmpty())
                    <table class="table" style="background:#fff;border-radius:6px;overflow:hidden">
                        <thead>
                            <tr>
                                <th>Tanggal</th>
                                <th>Jenis Asesmen</th>
                                <th>NOPEN / Kunjungan</th>
                                <th>Dokter Sp.KFR</th>
                                <th>Kesimpulan / Target</th>
                                <th>Uji Fungsi</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach($p->assessments as $a)
                                <tr>
                                    <td>{{ $a->assessment_date->format('d/m/Y') }}</td>
                                    <td>
                                        <span class="badge {{ $a->type == 'initial' ? 'blue' : ($a->type == 'final' ? 'green' : 'yellow') }}">
                                            {{ $a->type == 'initial' ? 'Asesmen Awal' : ($a->type == 'final' ? 'Evaluasi Akhir' : 'Reasesmen Berkala') }}
                                        </span>
                                    </td>
                                    <td>
                                        @if($a->visit)
                                            <b>{{ $a->visit->registration_no }}</b>
                                            @if($a->visit->visit_no)<div class="muted">{{ $a->visit->visit_no }}</div>@endif
                                        @else
                                            <span class="muted">-</span>
                                        @endif
                                    </td>
                                    <td>{{ $a->user->name }}</td>
                                    <td>{{ Str::limit($a->clinical_conclusion ?: $a->goal, 55) }}</td>
                                    <td>
                                        @forelse($a->results as $r)
                                            <div>{{ $r->instrument_name }}: {{ $r->numeric_value ?? $r->text_value }} {{ $r->unit }}</div>
                                        @empty
                                            <span class="muted">-</span>
                                        @endforelse
                                    </td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                @else
                    <p class="muted" style="margin:4px 0 0;font-size:12px">Belum ada data asesmen/reasesmen pada Periode {{ $p->period_number }}.</p>
                @endif
            </div>

            {{-- 2. PROTOKOL TERAPI PERIODE INI --}}
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:9px;padding:14px;margin-bottom:14px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                    <b style="color:var(--navy)">2. Protokol Terapi Periode {{ $p->period_number }}</b>
                    <span class="muted" style="font-size:12px">Riil Hadir: <b>{{ $present }}/8 Sesi</b></span>
                </div>
                @if($p->protocols->count())
                    <table class="table" style="background:#fff;border-radius:6px;overflow:hidden">
                        <thead>
                            <tr>
                                <th>Versi</th>
                                <th>Program Terapi</th>
                                <th>Frekuensi & Durasi</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach($p->protocols as $pr)
                                <tr>
                                    <td><b>v{{ $pr->version }}</b></td>
                                    <td>{{ Str::limit($pr->therapy_program, 70) }}</td>
                                    <td>{{ $pr->frequency_per_week }}x/minggu · {{ $pr->duration_weeks }} minggu</td>
                                    <td><span class="badge {{ $pr->status == 'active' ? 'green' : '' }}">{{ $pr->status }}</span></td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                @else
                    <p class="muted" style="margin:4px 0 0;font-size:12px">Protokol terapi belum dibuat untuk periode ini.</p>
                @endif
            </div>

            {{-- 3. RIWAYAT SESI TERAPI DENGAN STATUS KEHADIRAN --}}
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:9px;padding:14px;margin-bottom:14px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                    <b style="color:var(--navy)">3. Log Kehadiran & Sesi Terapi (Periode {{ $p->period_number }})</b>
                    <span class="muted" style="font-size:12px">{{ $p->sessions->count() }} catatan kehadiran</span>
                </div>
                @if($p->sessions->isNotEmpty())
                    <table class="table" style="background:#fff;border-radius:6px;overflow:hidden">
                        <thead>
                            <tr>
                                <th>Tanggal</th>
                                <th>Sesi Ke-</th>
                                <th>NOPEN / Kunjungan</th>
                                <th>Status Kehadiran</th>
                                <th>Tindakan / Catatan</th>
                                <th>Supervisi Sp.KFR</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach($p->sessions->sortBy('session_date') as $s)
                                <tr>
                                    <td>{{ $s->session_date->format('d/m/Y') }}</td>
                                    <td><b>Sesi {{ $s->session_number }}</b></td>
                                    <td>
                                        @if($s->visit)
                                            <b>{{ $s->visit->registration_no }}</b>
                                            @if($s->visit->visit_no)<div class="muted">{{ $s->visit->visit_no }}</div>@endif
                                        @else
                                            <span class="muted">-</span>
                                        @endif
                                    </td>
                                    <td>
                                        @if($s->attendance_status == 'present')
                                            <span class="badge green">✓ Hadir (Klaim)</span>
                                        @elseif($s->attendance_status == 'absent')
                                            <span class="badge red">✗ Tidak Hadir</span>
                                        @else
                                            <span class="badge yellow">⟳ Jadwal Ulang</span>
                                        @endif
                                    </td>
                                    <td>{{ Str::limit($s->therapy_action, 45) }}</td>
                                    <td>
                                        @if($s->verified_at)
                                            <span class="badge green">Terverifikasi</span>
                                        @else
                                            <span class="badge yellow">Belum</span>
                                        @endif
                                    </td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                @else
                    <p class="muted" style="margin:4px 0 0;font-size:12px">Belum ada sesi terapi yang didokumentasikan pada periode ini.</p>
                @endif
            </div>

            {{-- 4. FORM KEPUTUSAN PERIODE --}}
            @if($p->status == 'active' && in_array(auth()->user()->role, ['admin', 'doctor']))
                <form method="post" action="{{ route('clinical.decision', $p) }}" class="formgrid" style="margin-top:15px;background:#fefce8;border:1px solid #fef08a;border-radius:9px;padding:14px">
                    @csrf
                    <div style="grid-column:1/-1">
                        <b>4. Keputusan Evaluasi Akhir Periode {{ $p->period_number }}</b>
                        <div class="muted" style="font-size:12px">Tentukan langkah setelah seluruh sesi dan evaluasi reasesmen diselesaikan:</div>
                    </div>
                    <div class="field">
                        <label>Keputusan *</label>
                        <select name="decision">
                            <option value="continue">Lanjut periode berikutnya (buka Periode {{ $p->period_number + 1 }})</option>
                            <option value="modify">Modifikasi program (selesaikan siklus ini)</option>
                            <option value="complete">Selesai rehabilitasi (tutup episode)</option>
                            <option value="refer">Rujuk / kembali ke DPJP perujuk</option>
                        </select>
                    </div>
                    <div class="field">
                        <label>Tanggal mulai periode berikutnya (jika lanjut)</label>
                        <input type="date" name="next_start_date">
                    </div>
                    <div class="field" style="grid-column:1/-1">
                        <label>Alasan dan catatan keputusan *</label>
                        <textarea name="decision_notes" required placeholder="Catatan kemajuan klinis atau justifikasi melanjutkan periode..."></textarea>
                    </div>
                    <div>
                        <button class="btn green">Simpan Keputusan Periode</button>
                    </div>
                </form>
            @elseif($p->decision)
                <div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:9px;padding:12px;margin-top:10px">
                    <b>Keputusan Periode:</b> <span class="badge">{{ strtoupper($p->decision) }}</span>
                    <p style="margin:4px 0 0">{{ $p->decision_notes }}</p>
                </div>
            @endif
        </div>
    @endforeach
</div>

{{-- ASESMEN TANPA PERIODE (JIKA ADA) --}}
@php
    $unassigned = $episode->assessments->whereNull('period_id');
@endphp
@if($unassigned->isNotEmpty())
    <div class="card">
        <h2>Asesmen Konsultasi / Belum Ditautkan ke Periode</h2>
        <table class="table">
            <thead>
                <tr>
                    <th>Tanggal</th>
                    <th>Jenis</th>
                    <th>NOPEN / Kunjungan</th>
                    <th>Dokter</th>
                    <th>Kesimpulan</th>
                    <th>Uji Fungsi</th>
                </tr>
            </thead>
            <tbody>
                @foreach($unassigned as $a)
                    <tr>
                        <td>{{ $a->assessment_date->format('d/m/Y') }}</td>
                        <td><span class="badge">{{ $a->type }}</span></td>
                        <td>
                            @if($a->visit)
                                <b>{{ $a->visit->registration_no }}</b>
                                @if($a->visit->visit_no)<div class="muted">{{ $a->visit->visit_no }}</div>@endif
                            @else - @endif
                        </td>
                        <td>{{ $a->user->name }}</td>
                        <td>{{ Str::limit($a->clinical_conclusion ?: $a->goal, 60) }}</td>
                        <td>
                            @forelse($a->results as $r)
                                <div>{{ $r->instrument_name }}: {{ $r->numeric_value ?? $r->text_value }} {{ $r->unit }}</div>
                            @empty
                                <span class="muted">-</span>
                            @endforelse
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>
@endif

<div class="card">
    <h2>Riwayat Kunjungan (NOPEN SIMGOS) Episode Ini</h2>
    <table class="table">
        <thead>
            <tr>
                <th>Tanggal</th>
                <th>No. Pendaftaran (NOPEN)</th>
                <th>No. Kunjungan</th>
                <th>No. SEP</th>
                <th>Unit</th>
            </tr>
        </thead>
        <tbody>
            @forelse($episode->visits as $v)
                <tr>
                    <td>{{ $v->visit_date->format('d/m/Y') }}</td>
                    <td><b>{{ $v->registration_no }}</b></td>
                    <td>{{ $v->visit_no ?: '-' }}</td>
                    <td>{{ $v->sep_no ?: '-' }}</td>
                    <td>{{ $v->unit_name ?: '-' }}</td>
                </tr>
            @empty
                <tr><td colspan="5">Belum ada referensi kunjungan tertaut.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
