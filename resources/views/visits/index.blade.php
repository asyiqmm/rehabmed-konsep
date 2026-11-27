@extends('layouts.app')
@section('title', 'Kunjungan (NOPEN)')
@section('content')
<div class="pagehead">
    <div>
        <h1>Referensi Kunjungan (NOPEN SIMGOS)</h1>
        <div class="muted">Catat Nomor Pendaftaran, No. Kunjungan, dan SEP setiap kali pasien datang. Kunjungan otomatis ditautkan ke Episode aktif pasien.</div>
    </div>
</div>

<form method="post" action="{{ route('visits.store') }}" class="card">
    @csrf
    <h2>Catat Referensi Kunjungan Baru</h2>
    <div class="formgrid">
        <div class="field">
            <label>Pasien *</label>
            <select name="patient_id" required>
                <option value="">Pilih pasien</option>
                @foreach($patients as $p)
                    <option value="{{ $p->id }}">
                        {{ $p->medical_record_no }} — {{ $p->name }}
                        @if($p->episodes->isNotEmpty())
                            (Episode Aktif #{{ $p->episodes->first()->id }})
                        @else
                            (Belum ada Episode aktif)
                        @endif
                    </option>
                @endforeach
            </select>
        </div>
        <div class="field">
            <label>Tanggal Kunjungan *</label>
            <input type="date" name="visit_date" value="{{ date('Y-m-d') }}" required>
        </div>
        <div class="field">
            <label>No. Pendaftaran (NOPEN) *</label>
            <input name="registration_no" placeholder="Contoh: 2611270001" required>
        </div>
        <div class="field">
            <label>No. Kunjungan Rehab Medik</label>
            <input name="visit_no" placeholder="Contoh: KJ-261127-001">
        </div>
        <div class="field">
            <label>No. SEP Kunjungan (jika BPJS)</label>
            <input name="sep_no" placeholder="Opsional">
        </div>
        <div class="field">
            <label>Unit Layanan</label>
            <select name="unit_name">
                <option value="Poli Rehab Medik">Poli Rehab Medik</option>
                <option value="Fisioterapi">Fisioterapi</option>
                <option value="Okupasi Terapi">Okupasi Terapi</option>
                <option value="Terapi Wicara">Terapi Wicara</option>
            </select>
        </div>
    </div>
    <div class="field">
        <label>Catatan</label>
        <input name="notes" placeholder="Opsional">
    </div>
    <button class="btn">Simpan & Lanjutkan ke Episode</button>
</form>

<div class="card">
    <h2>Riwayat Referensi Kunjungan</h2>
    <form class="actions" style="margin-bottom:14px">
        <input name="q" value="{{ request('q') }}" placeholder="Cari NOPEN / No. Kunjungan / SEP / Nama / RM" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;min-width:280px">
        <button class="btn secondary">Cari</button>
    </form>
    <table class="table">
        <thead>
            <tr>
                <th>Tanggal</th>
                <th>Pasien</th>
                <th>No. Pendaftaran (NOPEN)</th>
                <th>No. Kunjungan</th>
                <th>No. SEP</th>
                <th>Unit</th>
                <th>Episode & Periode Aktif</th>
            </tr>
        </thead>
        <tbody>
            @forelse($visits as $v)
                <tr>
                    <td>{{ $v->visit_date->format('d/m/Y') }}</td>
                    <td>
                        {{ $v->patient->name }}
                        <div class="muted">{{ $v->patient->medical_record_no }}</div>
                    </td>
                    <td><b>{{ $v->registration_no }}</b></td>
                    <td>{{ $v->visit_no ?: '-' }}</td>
                    <td>{{ $v->sep_no ?: '-' }}</td>
                    <td>{{ $v->unit_name ?: '-' }}</td>
                    <td>
                        @if($v->episode)
                            <a href="{{ route('episodes.show', $v->episode) }}">Episode #{{ $v->episode->id }}</a>
                            @if($v->episode->periods->isNotEmpty())
                                <span class="badge green">Periode {{ $v->episode->periods->first()->period_number }}</span>
                            @endif
                        @else
                            <a class="btn small secondary" href="{{ route('episodes.create', ['patient_id' => $v->patient_id, 'visit_id' => $v->id]) }}">Buat Episode</a>
                        @endif
                    </td>
                </tr>
            @empty
                <tr><td colspan="7">Belum ada data kunjungan.</td></tr>
            @endforelse
        </tbody>
    </table>
    {{ $visits->links() }}
</div>
@endsection
