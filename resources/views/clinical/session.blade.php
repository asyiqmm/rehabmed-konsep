@extends('layouts.app')
@section('title', 'Sesi Terapi')
@section('content')
<div class="pagehead">
    <div>
        <h1>Dokumentasi Sesi Terapi</h1>
        <div class="muted">{{ $period->episode->patient->name }} · Periode {{ $period->period_number }}</div>
    </div>
    <a class="btn secondary" href="{{ route('episodes.show', $period->episode) }}">Kembali</a>
</div>

{{-- STATUS KUOTA & PROGRES PERIODE --}}
@php
    $present = $period->present_sessions_count;
    $absent = $period->absent_sessions_count;
@endphp

<div class="card" style="border-left:4px solid {{ $present >= 8 ? '#dc2626' : ($present >= 4 ? '#d97706' : '#2563eb') }}">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <div>
            <b>Protokol Aktif v{{ $protocol->version }}</b>
            <p style="margin:4px 0">{{ $protocol->therapy_program }}</p>
            <p class="muted" style="margin:0">{{ $protocol->frequency_per_week }} kali/minggu · {{ $protocol->duration_weeks }} minggu (target 8 sesi hadir)</p>
        </div>
        <div style="text-align:right">
            <span class="badge {{ $present >= 8 ? 'red' : ($present >= 4 ? 'yellow' : 'green') }}" style="font-size:13px;padding:6px 12px">
                {{ $present }} / 8 Sesi Hadir
            </span>
            @if($absent > 0)
                <div class="muted" style="font-size:11px;margin-top:4px">{{ $absent }} catatan tidak hadir/tunda</div>
            @endif
        </div>
    </div>

    @if($present >= 8)
        <div class="alert" style="background:#fee2e2;color:#991b1b;margin-top:12px;margin-bottom:0">
            ⚠️ <b>Perhatian Kuota BPJS:</b> Pasien telah mencapai 8 sesi hadir pada periode ini. Sesi terapi baru tidak dijamin BPJS tanpa reasesmen oleh Dokter Sp.KFR & perpanjangan/pembukaan periode baru.
        </div>
    @elseif($present == 4)
        <div class="alert" style="background:#fef3c7;color:#92400e;margin-top:12px;margin-bottom:0">
            ℹ️ <b>Evaluasi 2 Minggu:</b> Pasien telah menyelesaikan 4 sesi hadir. Jadwalkan Reasesmen Tahap 1 oleh Dokter Sp.KFR untuk menilai efektivitas terapi.
        </div>
    @endif
</div>

<form method="post" class="card" action="{{ route('clinical.session.save', $period) }}">
    @csrf
    <input type="hidden" name="protocol_id" value="{{ $protocol->id }}">
    <div class="formgrid">
        <div class="field">
            <label>Tanggal sesi *</label>
            <input type="date" name="session_date" value="{{ date('Y-m-d') }}" required>
        </div>
        <div class="field">
            <label>Nomor urut sesi *</label>
            <input type="number" min="1" name="session_number" value="{{ $period->sessions->count() + 1 }}" required>
        </div>
        <div class="field">
            <label>Status Kehadiran *</label>
            <select name="attendance_status">
                <option value="present">Hadir (Dihitung dalam kuota 8 sesi tindakan)</option>
                <option value="absent">Tidak Hadir / Izin (Tidak memotong jatah sesi klaim)</option>
                <option value="rescheduled">Dijadwalkan Ulang</option>
            </select>
        </div>
    </div>

    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:9px;padding:12px;margin-bottom:14px">
        <b style="display:block;margin-bottom:8px">Referensi Kunjungan SIMGOS (NOPEN Kunjungan Ini)</b>
        <div class="formgrid">
            <div class="field">
                <label>Pilih Kunjungan Tercatat</label>
                <select name="visit_id">
                    <option value="">-- Input manual di sebelah / kosongkan --</option>
                    @foreach($visits as $v)
                        <option value="{{ $v->id }}">{{ $v->visit_date->format('d/m/Y') }} · NOPEN: {{ $v->registration_no }} @if($v->visit_no)({{ $v->visit_no }})@endif</option>
                    @endforeach
                </select>
            </div>
            <div class="field">
                <label>Atau Input NOPEN Baru</label>
                <input name="registration_no" placeholder="No. Pendaftaran SIMGOS">
            </div>
            <div class="field">
                <label>No. Kunjungan Baru</label>
                <input name="visit_no" placeholder="No. Kunjungan">
            </div>
            <div class="field">
                <label>No. SEP Kunjungan</label>
                <input name="sep_no" placeholder="SEP hari ini">
            </div>
        </div>
    </div>

    <div class="field">
        <label>Kondisi sebelum terapi *</label>
        <textarea name="before_condition" required placeholder="Keluhan subjektif, tanda vital, atau status fungsional awal pasien hari ini..."></textarea>
    </div>
    <div class="field">
        <label>Tindakan/program yang dilakukan *</label>
        <textarea name="therapy_action" required placeholder="Modalitas dan latihan fungsional yang diberikan sesuai protokol..."></textarea>
    </div>
    <div class="field">
        <label>Kondisi sesudah terapi *</label>
        <textarea name="after_condition" required placeholder="Respons klinis, keluhan pasca-latihan, edukasi rumah..."></textarea>
    </div>
    <div style="margin:12px 0">
        <label>
            <input type="checkbox" name="doctor_supervision" value="1">
            Pendampingan/pengawasan dokter Sp.KFR telah dilakukan sesuai ketentuan
        </label>
    </div>
    <div class="field">
        <label>Catatan Tambahan (misal alasan jika tidak hadir/izin)</label>
        <textarea name="notes" placeholder="Catatan tambahan (opsional)..."></textarea>
    </div>
    <button class="btn">Simpan Dokumentasi Sesi</button>
</form>

<div class="card">
    <h2>Riwayat Sesi Periode Ini</h2>
    <table class="table">
        <thead>
            <tr>
                <th>Tanggal</th>
                <th>Sesi</th>
                <th>NOPEN / Kunjungan</th>
                <th>Status Kehadiran</th>
                <th>Dokumentasi Tindakan</th>
                <th>Pengawasan / Verifikasi Sp.KFR</th>
            </tr>
        </thead>
        <tbody>
            @foreach($period->sessions()->with(['therapist','visit'])->orderBy('session_date')->get() as $s)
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
                            <span class="badge green">Diverifikasi {{ $s->verified_at->format('d/m/Y H:i') }}</span>
                        @else
                            <span class="badge yellow">Belum diverifikasi</span>
                            @if(in_array(auth()->user()->role, ['admin', 'doctor']))
                                <form method="post" action="{{ route('clinical.session.verify', $s) }}" style="display:inline-block;margin-top:4px">
                                    @csrf
                                    <button class="btn small">Verifikasi dokter</button>
                                </form>
                            @endif
                        @endif
                    </td>
                </tr>
            @endforeach
        </tbody>
    </table>
</div>
@endsection
