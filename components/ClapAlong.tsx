'use client';

import { useEffect, useState } from 'react';
import { audioEngine } from '@/lib/audio/engine';

/**
 * Palmas junto com o metrônomo: o círculo grande pulsa nos tempos de palma
 * e fica apagado nos tempos de silêncio. O aluno bate palmas junto — o app
 * não "escuta" as palmas; a marcação é uma autoavaliação honesta.
 */
export default function ClapAlong({
  beatsPerBar,
  bars,
  bpm,
  description,
  clapBeats,
  onComplete,
}: {
  beatsPerBar: number;
  bars: number;
  bpm: number;
  description: string;
  clapBeats: boolean[];
  onComplete?: () => void;
}) {
  const [playing, setPlaying] = useState(false);
  const [beatIndex, setBeatIndex] = useState(-1);
  const [finished, setFinished] = useState(false);
  const total = beatsPerBar * bars;

  useEffect(() => {
    return () => audioEngine.stopAll();
  }, []);

  const start = () => {
    setFinished(false);
    setBeatIndex(0);
    setPlaying(true);
    let count = 0;
    audioEngine.startMetronome({
      bpm,
      beatsPerBar,
      onTick: () => {
        const idx = count;
        setBeatIndex(idx);
        count += 1;
        if (count >= total) {
          setTimeout(() => {
            audioEngine.stopMetronome();
            setPlaying(false);
            setFinished(true);
            setBeatIndex(-1);
          }, (60 / bpm) * 1000);
        }
      },
    });
  };

  const stop = () => {
    audioEngine.stopMetronome();
    setPlaying(false);
    setBeatIndex(-1);
  };

  const isClapBeat = beatIndex >= 0 && clapBeats[beatIndex];
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4">
      <p className="mb-1 font-extrabold text-stone-800">Palmas com o metrônomo ({bpm} bpm)</p>
      <p className="mb-4 text-sm text-stone-600">{description}</p>
      <div className="mb-4 flex justify-center">
        <div
          className={`flex h-32 w-32 items-center justify-center rounded-full text-4xl font-extrabold text-white transition-all duration-100 ${
            playing && isClapBeat ? 'scale-110 bg-leaf' : playing ? 'scale-95 bg-stone-300' : 'bg-stone-200'
          }`}
        >
          {playing ? (isClapBeat ? '👏' : '…') : '♪'}
        </div>
      </div>
      <div className="mb-4 flex justify-center gap-2">
        {clapBeats.map((clap, i) => (
          <div
            key={i}
            className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold ${
              playing && beatIndex === i
                ? clap
                  ? 'bg-leaf text-white'
                  : 'bg-amber-400 text-white'
                : clap
                  ? 'bg-stone-200 text-stone-700'
                  : 'bg-stone-100 text-stone-400'
            }`}
          >
            {clap ? '👏' : '–'}
          </div>
        ))}
      </div>
      <p className="mb-3 text-center text-sm text-stone-600">
        {playing
          ? isClapBeat
            ? 'Palma agora!'
            : 'Silêncio — respire no lugar certo.'
          : finished
            ? 'Ciclo completo!'
            : 'Aperte começar e bata palmas nos tempos marcados.'}
      </p>
      <div className="flex gap-2">
        {!playing && !finished && (
          <button onClick={start} className="flex-1 rounded-xl bg-leaf px-5 py-3 font-extrabold text-white hover:bg-leaf-dark">
            ▶ Começar as palmas
          </button>
        )}
        {playing && (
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
              Consegui acompanhar — concluir (+20 XP)
            </button>
          </>
        )}
      </div>
    </div>
  );
}
