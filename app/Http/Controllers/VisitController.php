<?php

namespace App\Http\Controllers;

use App\Models\{Episode, Patient, Visit};
use Illuminate\Http\Request;

class VisitController extends Controller
{
    public function index(Request $r)
    {
        $visits = Visit::with(['patient', 'episode.periods' => fn ($q) => $q->where('status', 'active')])
            ->when($r->q, function ($q, $v) {
                $q->where('registration_no', 'like', "%$v%")
                    ->orWhere('visit_no', 'like', "%$v%")
                    ->orWhere('sep_no', 'like', "%$v%")
                    ->orWhereHas('patient', fn ($p) => $p->where('name', 'like', "%$v%")->orWhere('medical_record_no', 'like', "%$v%"));
            })
            ->latest('visit_date')
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        $patients = Patient::with(['episodes' => fn ($q) => $q->where('status', 'active')->latest()])
            ->orderBy('name')
            ->get();

        return view('visits.index', compact('visits', 'patients'));
    }

    public function store(Request $r)
    {
        $d = $r->validate([
            'patient_id' => 'required|exists:patients,id',
            'registration_no' => 'required|string|max:60',
            'visit_no' => 'nullable|string|max:60',
            'sep_no' => 'nullable|string|max:80',
            'visit_date' => 'required|date',
            'unit_name' => 'nullable|string|max:100',
            'notes' => 'nullable|string',
        ]);

        $activeEpisode = Episode::where('patient_id', $d['patient_id'])
            ->where('status', 'active')
            ->latest()
            ->first();

        $d['episode_id'] = $activeEpisode?->id;
        $visit = Visit::create($d);

        if ($activeEpisode) {
            return redirect()->route('episodes.show', $activeEpisode)
                ->with('success', "Kunjungan {$visit->registration_no} berhasil dicatat dan ditautkan ke Episode #{$activeEpisode->id}.");
        }

        return redirect()->route('episodes.create', ['patient_id' => $d['patient_id'], 'visit_id' => $visit->id])
            ->with('success', "Kunjungan {$visit->registration_no} dicatat. Pasien belum memiliki Episode aktif, silakan buat Episode baru.");
    }
}
