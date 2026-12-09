'use client';

import { useEffect, useRef, useState } from 'react';
import { audioEngine } from '@/lib/audio/engine';

/**
 * Metrônomo com agendamento por lookahead (WebAudio).
 * O setInterval é só o relógio que agenda os cliques com antecedência;
 * o tempo do som vem do AudioContext.
 */
export default function Metronome({
  initialBpm = 60,
  beatsPerBar = 4,
  onBeat,
}: {
  initialBpm?: number;
  beatsPerBar?: number;
  onBeat?: (beat: number, accent: boolean) => void;
}) {
  const [bpm, setBpm] = useState(initialBpm);
  const [subdivision, setSubdivision] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(-1);
  const playingRef = useRef(false);

  useEffect(() => {
    return () => {
      audioEngine.stopMetronome();
      playingRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (playing) {
      audioEngine.startMetronome({
        bpm,
        beatsPerBar,
        subdivision,
        onTick: (beat) => {
          setCurrentBeat(beat);
          onBeat?.(beat, beat === 0);
        },
      });
    }
  }, [bpm, subdivision, beatsPerBar, playing, onBeat]);

  const toggle = () => {
    if (playing) {
      audioEngine.stopMetronome();
      setPlaying(false);
      playingRef.current = false;
      setCurrentBeat(-1);
    } else {
      setPlaying(true);
      playingRef.current = true;
    }
  };

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="font-extrabold text-stone-800">Metrônomo</span>
        <span className="rounded-full bg-stone-100 px-3 py-1 text-sm font-bold text-stone-700">
          {bpm} bpm
        </span>
      </div>
      <div className="mb-3 flex gap-2">
        {Array.from({ length: beatsPerBar }).map((_, i) => (
          <div
            key={i}
            className={`h-4 flex-1 rounded-full transition-colors ${
              playing && currentBeat === i ? (i === 0 ? 'bg-honey' : 'bg-leaf') : 'bg-stone-200'
            }`}
          />
        ))}
      </div>
      <label className="mb-1 block text-xs font-bold text-stone-500">
        Andamento: {bpm} bpm
      </label>
      <input
        type="range"
        min={40}
        max={160}
        value={bpm}
        onChange={(e) => setBpm(Number(e.target.value))}
        className="mb-3 w-full accent-[#58cc02]"
      />
      <div className="mb-3 flex items-center gap-2 text-sm">
        <span className="font-bold text-stone-600">Subdivisão:</span>
        {[1, 2, 4].map((s) => (
          <button
            key={s}
            onClick={() => setSubdivision(s)}
            className={`rounded-lg px-3 py-1 font-bold ${
              subdivision === s ? 'bg-leaf text-white' : 'bg-stone-100 text-stone-700'
            }`}
          >
            {s === 1 ? '1 por tempo' : s === 2 ? '2 (colcheias)' : '4 (semicolcheias)'}
          </button>
        ))}
      </div>
      <button
        onClick={toggle}
        className={`w-full rounded-xl px-4 py-3 font-extrabold text-white ${
          playing ? 'bg-red-500 hover:bg-red-600' : 'bg-leaf hover:bg-leaf-dark'
        }`}
      >
        {playing ? 'Parar' : 'Começar'}
      </button>
    </div>
  );
}
