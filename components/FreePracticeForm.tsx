'use client';

import { useState } from 'react';
import { logFreePractice } from '@/lib/actions';
import Metronome from '@/components/Metronome';
import SustainExercise from '@/components/SustainExercise';
import type { Instrument } from '@/lib/types';

export default function FreePracticeForm({
  instrument,
  minutesToday,
  xpToday,
}: {
  instrument: Instrument;
  minutesToday: number;
  xpToday: number;
}) {
  const [minutes, setMinutes] = useState(10);
  const [saved, setSaved] = useState(false);
  const [xp, setXp] = useState(0);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    const res = await logFreePractice(minutes);
    setSaving(false);
    if (res.ok) {
      setSaved(true);
      setXp(res.xp);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Metronome initialBpm={60} />
      <SustainExercise note="Dó" octave={5} beats={4} bpm={60} instrument={instrument} />
      <div className="rounded-2xl border border-line bg-surface p-4">
        <p className="mb-1 font-extrabold text-ink">Registrar a prática livre de hoje</p>
        <p className="mb-3 text-sm text-muted">
          A prática livre é repetição do que a aula já ensinou (notas longas, oitava, escalas, melodia) —
          não é conteúdo novo. Hoje você já praticou {minutesToday} min. Os minutos zeram a cada novo dia.
        </p>
        <label className="mb-3 block text-sm font-bold text-ink">
          Quantos minutos você praticou?
          <input
            type="number"
            min={1}
            max={180}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            className="mt-1 w-full rounded-xl border border-line p-3"
          />
        </label>
        <button
          onClick={save}
          disabled={saving}
          className="w-full rounded-xl bg-plum px-5 py-3 font-extrabold text-white hover:bg-plum-dark disabled:opacity-50"
        >
          {saving ? 'Salvando…' : 'Registrar prática livre'}
        </button>
        {saved && (
          <p className="mt-2 text-sm font-bold text-green-400">
            ✅ Registrado! {xp > 0 ? `+${xp} XP (recompensa diária de prática livre).` : 'A recompensa diária de 10 XP já foi dada hoje — vale 1x por dia corrido.'}
          </p>
        )}
        <p className="mt-2 text-xs text-muted">XP hoje: {xpToday} · Meta diária: 60 XP.</p>
      </div>
    </div>
  );
}
