'use client';

import { useEffect, useRef, useState } from 'react';
import { audioEngine } from '@/lib/audio/engine';
import { concertNoteName } from '@/lib/audio/notes';
import type { Instrument, SeqEvent } from '@/lib/types';

/**
 * Player de referência: toca a sequência (notas e pausas) com o som
 * transposto para o instrumento do aluno, com controle de andamento,
 * repetição e comparação lado a lado com a gravação do aluno.
 *
 * Se o professor enviou um áudio real (referenceAudioUrl), ele é usado e
 * rotulado "Gravação do professor". Sem ele, o som é sintetizado e rotulado
 * claramente como "Referência sintetizada" — nunca como gravação do professor.
 */
export default function ReferencePlayer({
  sequence,
  instrument,
  initialBpm = 60,
  referenceAudioUrl,
  referenceLabel,
  latestRecordingUrl,
}: {
  sequence: SeqEvent[];
  instrument: Instrument;
  initialBpm?: number;
  referenceAudioUrl?: string | null;
  referenceLabel?: string | null;
  latestRecordingUrl?: string | null;
}) {
  const [bpm, setBpm] = useState(initialBpm);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(-1);
  const [audioRate, setAudioRate] = useState(1);
  const audioRef = useRef<HTMLAudioElement>(null);
  const compareAudioRef = useRef<HTMLAudioElement | null>(null);
  const beatCount = useRef(0);
  const totalBeats = sequence.reduce((s, e) => s + e.beats, 0);

  /** Para a comparação (gravação do aluno) onde quer que ela esteja tocando. */
  const stopCompare = () => {
    const el = compareAudioRef.current;
    if (el) {
      el.pause();
      compareAudioRef.current = null;
    }
  };

  /** Velocidade da gravação real, sempre entre 0.5x e 1.5x. */
  const clampRate = (r: number) => Math.min(1.5, Math.max(0.5, r));

  useEffect(() => {
    const el = audioRef.current;
    return () => {
      audioEngine.stopAll();
      el?.pause();
      stopCompare();
    };
  }, []);

  // Trocar de referência (ex.: trocar de alto para tenor): o estado
  // "tocando" é zerado durante a renderização (padrão recomendado do React)
  // e o elemento de áudio é pausado com a velocidade reaplicada — trocar o
  // src zera o playbackRate e não pode deixar o estado preso no áudio anterior.
  const [prevUrl, setPrevUrl] = useState(referenceAudioUrl);
  if (prevUrl !== referenceAudioUrl) {
    setPrevUrl(referenceAudioUrl);
    setPlaying(false);
    setCurrentBeat(-1);
  }
  useEffect(() => {
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.playbackRate = clampRate(audioRate);
    }
    stopCompare();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [referenceAudioUrl]);

  // A velocidade vale para a gravação real; reaplicar sempre que mudar.
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = clampRate(audioRate);
  }, [audioRate]);

  const playSynth = () => {
    stopCompare();
    beatCount.current = 0;
    setCurrentBeat(0);
    audioEngine.playSequence(sequence, {
      bpm,
      instrument,
      loop,
      onBeat: (beat) => setCurrentBeat(beat % totalBeats),
      onEnd: () => {
        setPlaying(false);
        setCurrentBeat(-1);
      },
    });
    setPlaying(true);
  };

  const toggle = () => {
    if (playing) {
      audioEngine.stopAll();
      audioRef.current?.pause();
      stopCompare();
      setPlaying(false);
      setCurrentBeat(-1);
      return;
    }
    if (referenceAudioUrl && audioRef.current) {
      stopCompare();
      audioRef.current.playbackRate = clampRate(audioRate);
      audioRef.current.loop = loop;
      void audioRef.current.play();
      setPlaying(true);
    } else {
      playSynth();
    }
  };

  const playRecording = () => {
    if (!latestRecordingUrl) return;
    // A comparação é controlada por ref: para a referência, para uma
    // comparação anterior e registra o novo áudio — nunca toca por cima.
    audioEngine.stopAll();
    audioRef.current?.pause();
    stopCompare();
    const audio = new Audio(latestRecordingUrl);
    compareAudioRef.current = audio;
    audio.onended = () => {
      if (compareAudioRef.current === audio) compareAudioRef.current = null;
    };
    void audio.play();
  };

  const noteNames = sequence
    .filter((e) => e.type === 'note')
    .map((e) => `${e.note} (${concertNoteName(e.note!, e.octave ?? 5, instrument)} no ${instrument === 'alto' ? 'alto' : 'tenor'})`);

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-extrabold text-stone-800">Ouvir a referência</span>
        {referenceAudioUrl ? (
          <span className="rounded-full bg-sky/10 px-2 py-0.5 text-xs font-bold text-sky-700">
            🎙️ Gravação do professor{referenceLabel ? ` — ${referenceLabel}` : ''}
          </span>
        ) : (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
            🔊 Referência sintetizada (tom gerado pelo app — não é gravação do professor)
          </span>
        )}
      </div>

      {referenceAudioUrl && (
        <audio ref={audioRef} src={referenceAudioUrl} onEnded={() => setPlaying(false)} className="hidden" />
      )}

      <p className="mb-3 text-sm text-stone-600">
        Notas: {noteNames.join(' · ')}. Um Dó escrito soa{' '}
        {instrument === 'alto' ? 'Mi♭ no sax alto' : 'Si♭ no sax tenor'}.
      </p>

      <div className="mb-3 flex gap-1.5">
        {Array.from({ length: totalBeats }).map((_, i) => (
          <div
            key={i}
            className={`h-3 flex-1 rounded-full ${playing && currentBeat === i ? 'bg-leaf' : 'bg-stone-200'}`}
          />
        ))}
      </div>

      {/* O andamento em bpm só vale para o tom sintetizado. Com gravação real
          do professor, o andamento é a velocidade do áudio, abaixo. */}
      {!referenceAudioUrl && (
        <>
          <label className="mb-1 block text-xs font-bold text-stone-500">
            Andamento para tocar junto: {bpm} bpm
          </label>
          <input
            type="range"
            min={40}
            max={120}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="mb-1 w-full accent-[#58cc02]"
          />
        </>
      )}
      {referenceAudioUrl && (
        <>
          <p className="mb-1 text-xs font-bold text-sky-700">
            Tocando junto com a gravação do professor — ajuste a velocidade abaixo. O andamento em
            bpm só vale para o tom sintetizado.
          </p>
          <label className="mb-1 block text-xs font-bold text-stone-500">
            Velocidade do áudio do professor: {clampRate(audioRate).toFixed(2)}x
          </label>
          <input
            type="range"
            min={0.5}
            max={1.5}
            step={0.05}
            value={clampRate(audioRate)}
            onChange={(e) => {
              const rate = clampRate(Number(e.target.value));
              setAudioRate(rate);
              if (audioRef.current) audioRef.current.playbackRate = rate;
            }}
            className="mb-3 w-full accent-[#1cb0f6]"
          />
        </>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={toggle}
          className="rounded-xl bg-leaf px-5 py-3 font-extrabold text-white hover:bg-leaf-dark"
        >
          {playing ? '⏸ Parar' : '▶ Ouvir / tocar junto'}
        </button>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-stone-100 px-3 py-3 text-sm font-bold text-stone-700">
          <input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} />
          Repetir o trecho
        </label>
        {latestRecordingUrl && (
          <button
            onClick={playRecording}
            className="rounded-xl bg-sky px-4 py-3 font-extrabold text-white hover:opacity-90"
          >
            Comparar: ouvir minha gravação
          </button>
        )}
      </div>
      <p className="mt-2 text-xs text-stone-500">
        Dica: ouça primeiro, depois toque junto no mesmo andamento. A pausa também é tocada — o silêncio faz parte do exercício.
      </p>
    </div>
  );
}
