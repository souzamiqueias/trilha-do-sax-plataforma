'use client';

import { useEffect, useRef, useState } from 'react';
import { audioEngine } from '@/lib/audio/engine';
import { concertNoteName } from '@/lib/audio/notes';
import type { Instrument } from '@/lib/types';

/**
 * Exercício visual de sustentação para notas longas: uma barra enche ao
 * longo dos tempos enquanto o aluno segura o som. O metrônomo marca os
 * tempos e a nota de referência toca no início para o aluno ouvir a altura.
 */
export default function SustainExercise({
  note,
  octave,
  beats,
  bpm,
  instrument,
  onComplete,
}: {
  note: string;
  octave: number;
  beats: number;
  bpm: number;
  instrument: Instrument;
  onComplete?: () => void;
}) {
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [finished, setFinished] = useState(false);
  const rafRef = useRef<number | null>(null);
  const durationSec = (beats * 60) / bpm;

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      audioEngine.stopAll();
    };
  }, []);

  const start = () => {
    audioEngine.stopAll();
    setFinished(false);
    setProgress(0);
    setCurrentBeat(0);
    setRunning(true);
    audioEngine.playNote(note, octave, instrument, Math.min(durationSec, 4));
    audioEngine.startMetronome({
      bpm,
      beatsPerBar: beats,
      onTick: (beat) => setCurrentBeat(beat + 1),
    });
    const t0 = performance.now();
    const tick = (now: number) => {
      const elapsed = (now - t0) / 1000;
      const p = Math.min(1, elapsed / durationSec);
      setProgress(p);
      if (p >= 1) {
        setRunning(false);
        setFinished(true);
        audioEngine.stopMetronome();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const stop = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    audioEngine.stopAll();
    setRunning(false);
    setProgress(0);
    setCurrentBeat(0);
  };

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4">
      <p className="mb-1 font-extrabold text-stone-800">
        Sustentar o {note} por {beats} tempos ({bpm} bpm)
      </p>
      <p className="mb-3 text-sm text-stone-600">
        Inspire pela boca, de preferência pelos cantos, e segure o som sem deixar falhar.
        A barra enche enquanto o som dura — ela é o seu ar.
        {` (Soa ${concertNoteName(note, octave, instrument)} no ${instrument === 'alto' ? 'alto' : 'tenor'}.)`}
      </p>
      <div className="mb-2 h-8 w-full overflow-hidden rounded-full bg-stone-200">
        <div
          className={`h-full rounded-full transition-none ${finished ? 'bg-leaf' : 'bg-sky'}`}
          style={{ width: `${progress * 100}%` }}
        />
      </div>
      <p className="mb-3 text-center text-sm font-bold text-stone-700">
        {finished
          ? `✅ Você segurou ${beats} tempos!`
          : running
            ? `Segurando… tempo ${Math.min(currentBeat, beats)} de ${beats}`
            : 'Pronto? Inspire e aperte começar.'}
      </p>
      <div className="flex gap-2">
        {!running && !finished && (
          <button onClick={start} className="flex-1 rounded-xl bg-leaf px-5 py-3 font-extrabold text-white hover:bg-leaf-dark">
            ▶ Começar (segurar {beats} tempos)
          </button>
        )}
        {running && (
          <button onClick={stop} className="flex-1 rounded-xl bg-red-500 px-5 py-3 font-extrabold text-white">
            ■ Parar
          </button>
        )}
        {finished && (
          <>
            <button onClick={start} className="flex-1 rounded-xl bg-stone-200 px-5 py-3 font-extrabold text-stone-800">
              Repetir
            </button>
            <button
              onClick={onComplete}
              className="flex-1 rounded-xl bg-leaf px-5 py-3 font-extrabold text-white hover:bg-leaf-dark"
            >
              Consegui segurar — concluir (+20 XP)
            </button>
          </>
        )}
      </div>
    </div>
  );
}
