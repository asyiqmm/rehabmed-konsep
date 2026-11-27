@extends('layouts.app')
@section('title', 'Dashboard')
@section('content')
<div class="pagehead">
    <div>
        <h1>Dashboard</h1>
        <div class="muted">Ringkasan operasional dan kendali mutu Rehabilitasi Medik</div>
    </div>
    <a class="btn" href="{{ route('episodes.create') }}">＋ Episode baru</a>
</div>

<div class="grid">
    <div class="card">
        <div class="muted">Total pasien</div>
        <div class="stat">{{ $patients }}</div>
    </div>
    <div class="card">
        <div class="muted">Episode aktif</div>
        <div class="stat">{{ $activeEpisodes }}</div>
    </div>
    <div class="card">
        <div class="muted">Periode aktif</div>
        <div class="stat">{{ $activePeriods }}</div>
    </div>
    <div class="card">
        <div class="muted">Sesi hari ini</div>
        <div class="stat">{{ $sessionsToday }}</div>
    </div>
</div>

{{-- DAFTAR REMINDER REASESMEN BPJS & KLINIS --}}
<div class="card">
    <div class="pagehead" style="margin-bottom:10px">
        <div>
            <h2>Pengingat Jadwal Reasesmen (Reminder BPJS)</h2>
            <div class="muted">Berdasarkan aturan BPJS & PERDOSRI: Evaluasi dilakukan pada sesi hadir ke-4 (2 minggu), sesi hadir ke-8 (siklus penuh), atau batas 30 hari.</div>
        </div>
        <span class="badge {{ $dueAssessments > 0 ? 'red' : 'green' }}" style="font-size:13px;padding:6px 12px">
            {{ $dueAssessments }} Periode Perlu Tindakan
        </span>
    </div>

    @if($duePeriods->isNotEmpty())
        <table class="table">
            <thead>
                <tr>
                    <th>Pasien</th>
                    <th>Periode Aktif</th>
                    <th>Progres Sesi Hadir</th>
                    <th>Pemicu & Keterangan Pengingat</th>
                    <th>Aksi</th>
                </tr>
            </thead>
            <tbody>
                @foreach($duePeriods as $p)
                    @php $alert = $p->reassessment_alert; @endphp
                    <tr>
                        <td>
                            <b>{{ $p->episode->patient->name }}</b>
                            <div class="muted">RM {{ $p->episode->patient->medical_record_no }}</div>
                        </td>
                        <td>
                            <b>Periode {{ $p->period_number }}</b>
                            <div class="muted">{{ $p->start_date->format('d/m/Y') }} – {{ $p->planned_end_date->format('d/m/Y') }}</div>
                        </td>
                        <td>
                            <b style="font-size:15px;color:{{ $p->present_sessions_count >= 8 ? '#b91c1c' : ($p->present_sessions_count >= 4 ? '#b45309' : 'inherit') }}">
                                {{ $p->present_sessions_count }} / 8 Hadir
                            </b>
                            @if($p->absent_sessions_count > 0)
                                <div class="muted" style="font-size:11px">({{ $p->absent_sessions_count }} absen/ijin)</div>
                            @endif
                        </td>
                        <td>
                            <span class="badge {{ $alert['level'] == 'danger' ? 'red' : ($alert['level'] == 'warning' ? 'yellow' : 'blue') }}">
                                {{ $alert['title'] }}
                            </span>
                            <div style="font-size:12px;margin-top:4px;color:var(--text)">{{ $alert['message'] }}</div>
                        </td>
                        <td>
                            <div class="actions">
                                @if($alert['action_type'] == 'reassessment')
                                    <a class="btn small" href="{{ route('clinical.assessment', [$p->episode, 'period_id' => $p->id, 'type' => 'reassessment']) }}">
                                        ＋ Reasesmen
                                    </a>
                                @endif
                                <a class="btn small secondary" href="{{ route('episodes.show', $p->episode) }}">
                                    Detail
                                </a>
                            </div>
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    @else
        <p class="muted" style="margin:10px 0 0">Seluruh periode aktif saat ini berada dalam jadwal aman (belum mencapai batas sesi ke-4/ke-8 atau batas waktu 30 hari).</p>
    @endif
</div>

<div class="card">
    <h2>Episode terbaru</h2>
    <table class="table">
        <thead>
            <tr>
                <th>Pasien</th>
                <th>Diagnosis</th>
                <th>Mulai</th>
                <th>Status</th>
                <th></th>
            </tr>
        </thead>
        <tbody>
            @forelse($recent as $e)
                <tr>
                    <td>
                        {{ $e->patient->name }}
                        <div class="muted">{{ $e->patient->medical_record_no }}</div>
                    </td>
                    <td>{{ Str::limit($e->primary_diagnosis, 55) }}</td>
                    <td>{{ $e->start_date->format('d/m/Y') }}</td>
                    <td><span class="badge green">{{ strtoupper($e->status) }}</span></td>
                    <td><a href="{{ route('episodes.show', $e) }}">Detail</a></td>
                </tr>
            @empty
                <tr><td colspan="5">Belum ada episode.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
