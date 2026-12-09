'use client';

import { useEffect, useState } from 'react';
import { fingeringFor } from '@/lib/audio/notes';
import type { Fingering } from '@/lib/audio/notes';

/**
 * Diagrama de dedilhado do saxofone (esquemático): chaves da mão esquerda
 * (3), da mão direita (3), chave de oitava e chave do Dó grave.
 * As chaves pressionadas acendem em verde.
 */
export function FingeringDiagram({ fingering, size = 200 }: { fingering: Fingering; size?: number }) {
  const key = (cx: number, cy: number, pressed: boolean, r = 16, label?: string) => (
    <g key={`${cx}-${cy}`}>
      <circle cx={cx} cy={cy} r={r} fill={pressed ? '#58cc02' : '#e7e5e4'} stroke="#78716c" strokeWidth={2} />
      {label && (
        <text x={cx} y={cy + 5} textAnchor="middle" fontSize={12} fontWeight="bold" fill={pressed ? '#fff' : '#57534e'}>
          {label}
        </text>
      )}
    </g>
  );
  return (
    <svg width={size} height={size * 1.5} viewBox="0 0 200 300" className="mx-auto">
      <text x={100} y={18} textAnchor="middle" fontSize={13} fontWeight="bold" fill="#44403c">
        {fingering.label}
      </text>
      {key(150, 45, !!fingering.octaveKey, 13, '8ª')}
      <text x={150} y={78} textAnchor="middle" fontSize={10} fill="#78716c">
        chave de oitava
      </text>
      <text x={60} y={105} fontSize={11} fontWeight="bold" fill="#44403c">
        Mão esquerda
      </text>
      {key(100, 120, fingering.left.includes(1), 16, '1')}
      {key(100, 158, fingering.left.includes(2), 16, '2')}
      {key(100, 196, fingering.left.includes(3), 16, '3')}
      <text x={60} y={235} fontSize={11} fontWeight="bold" fill="#44403c">
        Mão direita
      </text>
      {key(100, 250, fingering.right.includes(1), 16, '1')}
      {key(100, 288, fingering.right.includes(2), 16, '2')}
      <circle cx={100} cy={326} r={16} fill={fingering.right.includes(3) ? '#58cc02' : '#e7e5e4'} stroke="#78716c" strokeWidth={2} />
      <text x={100} y={331} textAnchor="middle" fontSize={12} fontWeight="bold" fill={fingering.right.includes(3) ? '#fff' : '#57534e'}>
        3
      </text>
      {key(150, 326, !!fingering.lowCKey, 13, 'C')}
      <text x={150} y={356} textAnchor="middle" fontSize={10} fill="#78716c">
        Dó grave
      </text>
    </svg>
  );
}

/** Anima a sequência de dedilhados (ex.: a descida Dó → Dó grave), uma nota por vez. */
export default function FingeringSequence({
  notes,
  bpm = 60,
}: {
  notes: { note: string; octave: number }[];
  bpm?: number;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const stepMs = (60 / bpm) * 4000; // 4 tempos por nota, como no exercício
    const t = setInterval(() => {
      setIndex((i) => {
        if (i >= notes.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, stepMs);
    return () => clearInterval(t);
  }, [playing, bpm, notes.length]);

  const current = notes[index];
  const fingering = fingeringFor(current.note, current.octave);
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-extrabold text-stone-800">
          {current.note} {current.octave === 4 && current.note === 'Dó' ? '(grave)' : ''} — nota {index + 1} de {notes.length}
        </span>
        <button
          onClick={() => {
            if (playing) setPlaying(false);
            else {
              setIndex(0);
              setPlaying(true);
            }
          }}
          className="rounded-xl bg-leaf px-4 py-2 font-extrabold text-white hover:bg-leaf-dark"
        >
          {playing ? '⏸ Pausar' : '▶ Ver a descida'}
        </button>
      </div>
      <FingeringDiagram fingering={fingering} />
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        {notes.map((n, i) => (
          <button
            key={i}
            onClick={() => {
              setIndex(i);
              setPlaying(false);
            }}
            className={`rounded-lg px-2.5 py-1 text-sm font-bold ${
              i === index ? 'bg-leaf text-white' : 'bg-stone-100 text-stone-700'
            }`}
          >
            {n.note}
          </button>
        ))}
      </div>
      <p className="mt-2 text-center text-sm text-stone-600">
        {index === 0 && current.note === 'Dó'
          ? 'Dó do 3º espaço: só o dedo médio da mão esquerda.'
          : index === 1
            ? 'Si: é uma TROCA — sai o médio, entra o indicador. Não é um acréscimo!'
            : 'Um dedo por vez, 4 tempos por nota, com pausa de 4 tempos.'}
      </p>
    </div>
  );
}
