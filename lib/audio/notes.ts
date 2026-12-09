import type { Instrument } from '../types';

/**
 * Notas escritas e transposição (plano, item 3.4):
 * os dedilhados são iguais, mas o som real muda por instrumento.
 * Um Dó escrito soa Mi♭ no sax alto e Si♭ no sax tenor (som de concerto).
 *
 * Convenção: o Dó do 3º espaço (primeira nota do método) é o Dó escrito
 * de oitava 5 (C5 = 523 Hz escrito). O Dó grave é o Dó escrito de oitava 4.
 * Alto (Mi♭): soa uma 6ª maior abaixo do escrito (-9 semitons).
 * Tenor (Si♭): soa uma 9ª maior abaixo do escrito (-14 semitons).
 */

export const NOTE_SEMITONES: Record<string, number> = {
  'Dó': 0,
  'Ré': 2,
  'Mi': 4,
  'Fá': 5,
  'Sol': 7,
  'Lá': 9,
  'Si': 11,
};

export function writtenMidi(note: string, octave: number): number {
  const st = NOTE_SEMITONES[note];
  if (st === undefined) throw new Error(`Nota desconhecida: ${note}`);
  return 12 * (octave + 1) + st;
}

/** Altura de concerto (o que realmente soa) para o instrumento do aluno. */
export function concertMidi(note: string, octave: number, instrument: Instrument): number {
  const written = writtenMidi(note, octave);
  return instrument === 'alto' ? written - 9 : written - 14;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Nome da nota de concerto correspondente (para exibir "soa Mi♭ no alto"). */
const CONCERT_NAMES = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'];
const FLAT_NAMES: Record<string, string> = {
  'Dó#': 'Ré♭',
  'Ré#': 'Mi♭',
  'Fá#': 'Sol♭',
  'Sol#': 'Lá♭',
  'Lá#': 'Si♭',
};

export function concertNoteName(note: string, octave: number, instrument: Instrument): string {
  const midi = concertMidi(note, octave, instrument);
  const name = CONCERT_NAMES[((midi % 12) + 12) % 12];
  return FLAT_NAMES[name] ?? name;
}

/** Dedilhado da descida da Aula 1 (roteiro — tabela [confirmar] no instrumento). */
export interface Fingering {
  label: string;
  /** Chaves da mão esquerda: 1 = indicador, 2 = médio, 3 = anelar. */
  left: number[];
  /** Chaves da mão direita: 1 = indicador, 2 = médio, 3 = anelar. */
  right: number[];
  octaveKey?: boolean;
  lowCKey?: boolean;
}

export const FINGERINGS: Record<string, Fingering> = {
  'Dó-5': { label: 'Dó (3º espaço)', left: [2], right: [] },
  'Si-4': { label: 'Si', left: [1], right: [] },
  'Lá-4': { label: 'Lá', left: [1, 2], right: [] },
  'Sol-4': { label: 'Sol', left: [1, 2, 3], right: [] },
  'Fá-4': { label: 'Fá', left: [1, 2, 3], right: [1] },
  'Mi-4': { label: 'Mi', left: [1, 2, 3], right: [1, 2] },
  'Ré-4': { label: 'Ré', left: [1, 2, 3], right: [1, 2, 3] },
  'Dó-4': { label: 'Dó grave', left: [1, 2, 3], right: [1, 2, 3], lowCKey: true },
  // Região média/aguda (Aula 2) — mesma posição da oitava grave + chave de oitava.
  'Ré-5': { label: 'Ré (agudo)', left: [1, 2, 3], right: [1, 2, 3], octaveKey: true },
  'Mi-5': { label: 'Mi (agudo)', left: [1, 2, 3], right: [1, 2], octaveKey: true },
  'Fá-5': { label: 'Fá (agudo)', left: [1, 2, 3], right: [1], octaveKey: true },
};

export function fingeringFor(note: string, octave: number): Fingering {
  return FINGERINGS[`${note}-${octave}`] ?? { label: `${note}`, left: [], right: [] };
}
