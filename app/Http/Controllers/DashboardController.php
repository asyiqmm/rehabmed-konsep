<?php

namespace App\Http\Controllers;

use App\Models\{Episode, Patient, Period, TherapySession};

class DashboardController extends Controller
{
    public function __invoke()
    {
        $activeEpisodes = Episode::where('status', 'active')->count();

        $activePeriods = Period::with(['episode.patient', 'sessions', 'assessments'])
            ->where('status', 'active')
            ->get();

        $duePeriods = $activePeriods->filter(fn ($p) => $p->reassessment_alert !== null)->values();

        return view('dashboard', [
            'patients' => Patient::count(),
            'activeEpisodes' => $activeEpisodes,
            'activePeriods' => $activePeriods->count(),
            'sessionsToday' => TherapySession::whereDate('session_date', today())->count(),
            'dueAssessments' => $duePeriods->count(),
            'duePeriods' => $duePeriods,
            'recent' => Episode::with('patient')->latest()->take(8)->get(),
        ]);
    }
}
