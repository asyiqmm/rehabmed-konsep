@extends('layouts.app') @section('title','Episode Baru') @section('content')
<div class="pagehead">
    <div>
        <h1>Buat Episode Rehabilitasi</h1>
        <div class="muted">Mulai episode rehabilitasi baru untuk pasien. Periode 1 akan dibuat otomatis.</div>
    </div>
    <a class="btn secondary" href="{{ route('episodes.index') }}">Kembali</a>
</div>
<form method="post" action="{{ route('episodes.store') }}" class="card">
    @csrf
    @if(request('visit_id'))
        <input type="hidden" name="visit_id" value="{{ request('visit_id') }}">
    @endif
    <div class="formgrid">
        <div class="field">
            <label>Pasien *</label>
            <select name="patient_id" required>
                <option value="">Pilih pasien</option>
                @foreach($patients as $p)
                    <option value="{{ $p->id }}" @selected(old('patient_id', request('patient_id'))==$p->id)>
                        {{ $p->medical_record_no }} — {{ $p->name }}
                    </option>
                @endforeach
            </select>
            <small>Pasien belum ada? Tambahkan melalui menu Data Pasien.</small>
        </div>
        <div class="field">
            <label>Tanggal mulai episode *</label>
            <input type="date" name="start_date" required value="{{ old('start_date', date('Y-m-d')) }}">
        </div>
    </div>
    <div class="field">
        <label>Diagnosis medis *</label>
        <textarea name="primary_diagnosis" required placeholder="Contoh: Post Stroke Iskemik Kronik / Low Back Pain Myogenic">{{ old('primary_diagnosis') }}</textarea>
    </div>
    <div class="field">
        <label>Diagnosis fungsional</label>
        <textarea name="functional_diagnosis" placeholder="Contoh: Gangguan ambulasi dan aktivitas kehidupan sehari-hari (AKS)">{{ old('functional_diagnosis') }}</textarea>
    </div>
    <div class="field">
        <label>Catatan</label>
        <textarea name="notes" placeholder="Catatan tambahan klinis atau administratif (opsional)">{{ old('notes') }}</textarea>
    </div>
    <button class="btn">Buat Episode + Periode 1</button>
</form>
@endsection
