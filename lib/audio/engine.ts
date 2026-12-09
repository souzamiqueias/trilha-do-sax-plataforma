/**
 * Motor musical próprio — sequenciador por eventos com lookahead (WebAudio).
 *
 * Regras da auditoria, implementadas aqui:
 * - Sequenciador por eventos com NOTAS e PAUSAS: o exercício da primeira
 *   oitava é 4 tempos tocados + 4 de pausa por nota — o player precisa
 *   tocar o silêncio (a pausa é um evento, não um "buraco").
 * - Compassos, andamentos, subdivisões e acentuação (metrônomo com acento
 *   no tempo 1 e subdivisão em 1, 2 ou 4 por tempo).
 * - Metrônomo com agendamento por lookahead via WebAudio (o setInterval é
 *   só o "relógio" que agenda com antecedência; o tempo do som vem do
 *   AudioContext, nunca do setInterval).
 * - Duração das notas derivada do BPM — sem mínimo fixo de 0,5s que faça
 *   notas se sobreporem acima de 120 BPM.
 */
import type { SeqEvent } from '../types';
import { concertMidi, midiToFreq } from './notes';
import type { Instrument } from '../types';

export interface SequenceOptions {
  bpm: number;
  instrument: Instrument;
  /** Tocar a sequência em loop (repetir compasso / tocar junto). */
  loop?: boolean;
  /** Volume 0..1. */
  volume?: number;
  /** Chamado no início de cada tempo (para piscar o indicador visual). */
  onBeat?: (beatIndex: number, time: number) => void;
  /** Chamado ao fim da sequência (quando não há loop). */
  onEnd?: () => void;
}

interface ScheduledOsc {
  osc: OscillatorNode;
  gain: GainNode;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private generation = 0;
  private activeOscs = new Set<ScheduledOsc>();
  private seqState: {
    events: SeqEvent[];
    opts: SequenceOptions;
    index: number;
    nextTime: number;
    beatSec: number;
    totalBeats: number;
    beatCounter: number;
  } | null = null;
  private metroState: {
    bpm: number;
    beatsPerBar: number;
    subdivision: number;
    nextTime: number;
    beatCounter: number;
    onTick?: (beat: number, sub: number, accent: boolean, time: number) => void;
    volume: number;
  } | null = null;

  ensure(): AudioContext {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  /** Duração de 1 tempo em segundos, derivada do BPM. */
  static beatSeconds(bpm: number): number {
    return 60 / bpm;
  }

  /** Toca uma nota escrita (transposta para o instrumento) imediatamente. */
  playNote(note: string, octave: number, instrument: Instrument, durationSec: number, volume = 0.5): void {
    const ctx = this.ensure();
    const midi = concertMidi(note, octave, instrument);
    this.scheduleTone(midi, ctx.currentTime, durationSec, volume);
  }

  private scheduleTone(midi: number, startTime: number, duration: number, volume: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    // Tom de sax aproximado: fundamental senoidal + leve harmônico.
    osc.type = 'triangle';
    osc.frequency.value = midiToFreq(midi);
    const peak = volume * 0.5;
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.03);
    gain.gain.setValueAtTime(peak, Math.max(startTime + 0.03, startTime + duration - 0.08));
    gain.gain.linearRampToValueAtTime(0, startTime + duration);
    osc.connect(gain).connect(ctx.destination);
    const entry: ScheduledOsc = { osc, gain };
    this.activeOscs.add(entry);
    osc.onended = () => this.activeOscs.delete(entry);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  private scheduleClick(time: number, accent: boolean, volume: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = accent ? 1568 : 1046;
    gain.gain.setValueAtTime(accent ? volume * 0.4 : volume * 0.25, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
    osc.connect(gain).connect(ctx.destination);
    const entry: ScheduledOsc = { osc, gain };
    this.activeOscs.add(entry);
    osc.onended = () => this.activeOscs.delete(entry);
    osc.start(time);
    osc.stop(time + 0.08);
  }

  /** Toca uma sequência de notas e pausas com lookahead. */
  playSequence(events: SeqEvent[], opts: SequenceOptions): void {
    const ctx = this.ensure();
    this.stopSequence();
    const gen = ++this.generation;
    const beatSec = AudioEngine.beatSeconds(opts.bpm);
    const totalBeats = events.reduce((s, e) => s + e.beats, 0);
    this.seqState = {
      events,
      opts,
      index: 0,
      nextTime: ctx.currentTime + 0.1,
      beatSec,
      totalBeats,
      beatCounter: 0,
    };
    const lookahead = 0.12;
    const tickMs = 25;
    this.timer = setInterval(() => {
      if (gen !== this.generation || !this.seqState || !this.ctx) return;
      const state = this.seqState;
      while (state.index < state.events.length) {
        const ev = state.events[state.index];
        const dur = ev.beats * state.beatSec;
        const start = state.nextTime;
        if (start > this.ctx.currentTime + lookahead) break;
        if (ev.type === 'note' && ev.note) {
          const midi = concertMidi(ev.note, ev.octave ?? 5, state.opts.instrument);
          // Leve respiro entre notas ligadas: 92% da duração.
          this.scheduleTone(midi, start, dur * 0.92, state.opts.volume ?? 0.5);
        }
        // 'rest' = silêncio: nenhum oscilador é agendado — a pausa é tocada.
        // O indicador visual avança UM TEMPO por vez, mesmo quando o evento
        // dura 2 ou 4 tempos: um onBeat por tempo, no instante de cada tempo.
        for (let b = 0; b < ev.beats; b++) {
          const beatIdx = state.beatCounter + b;
          const beatStart = start + b * state.beatSec;
          const delayMs = Math.max(0, (beatStart - this.ctx.currentTime) * 1000);
          const capturedGen = gen;
          setTimeout(() => {
            if (capturedGen === this.generation) state.opts.onBeat?.(beatIdx, beatStart);
          }, delayMs);
        }
        state.nextTime += dur;
        state.beatCounter += ev.beats;
        state.index += 1;
      }
      if (state.index >= state.events.length) {
        if (state.opts.loop) {
          state.index = 0;
          state.nextTime = Math.max(state.nextTime, this.ctx.currentTime + 0.05);
          state.beatCounter = 0;
        } else {
          const endAt = state.nextTime;
          const delayMs = Math.max(0, (endAt - this.ctx.currentTime) * 1000);
          const capturedGen = gen;
          const onEnd = state.opts.onEnd;
          setTimeout(() => {
            if (capturedGen === this.generation) onEnd?.();
          }, delayMs);
          this.stopSequenceTimer();
        }
      }
    }, tickMs);
  }

  stopSequence(): void {
    this.stopSequenceTimer();
    this.seqState = null;
  }

  private stopSequenceTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /** Metrônomo com lookahead, acento no tempo 1 e subdivisão. */
  startMetronome(opts: {
    bpm: number;
    beatsPerBar?: number;
    subdivision?: number; // 1, 2 ou 4 cliques por tempo
    volume?: number;
    onTick?: (beat: number, sub: number, accent: boolean, time: number) => void;
  }): void {
    const ctx = this.ensure();
    this.stopMetronome();
    const gen = ++this.generation;
    const beatsPerBar = opts.beatsPerBar ?? 4;
    const subdivision = opts.subdivision ?? 1;
    const subSec = AudioEngine.beatSeconds(opts.bpm) / subdivision;
    this.metroState = {
      bpm: opts.bpm,
      beatsPerBar,
      subdivision,
      nextTime: ctx.currentTime + 0.1,
      beatCounter: 0,
      onTick: opts.onTick,
      volume: opts.volume ?? 0.6,
    };
    const lookahead = 0.12;
    this.timer = setInterval(() => {
      if (gen !== this.generation || !this.metroState || !this.ctx) return;
      const m = this.metroState;
      while (m.nextTime < this.ctx.currentTime + lookahead) {
        const totalSub = m.beatCounter;
        const beat = Math.floor(totalSub / subdivision) % beatsPerBar;
        const sub = totalSub % subdivision;
        const accent = sub === 0 && beat === 0;
        this.scheduleClick(m.nextTime, accent, m.volume);
        const delayMs = Math.max(0, (m.nextTime - this.ctx.currentTime) * 1000);
        const capturedGen = gen;
        const t = m.nextTime;
        setTimeout(() => {
          if (capturedGen === this.generation) m.onTick?.(beat, sub, accent, t);
        }, delayMs);
        m.nextTime += subSec;
        m.beatCounter += 1;
      }
    }, 25);
  }

  stopMetronome(): void {
    this.stopSequenceTimer();
    this.metroState = null;
  }

  /** Para tudo: sequências, metrônomo e osciladores agendados. */
  stopAll(): void {
    this.generation += 1;
    this.stopSequenceTimer();
    this.seqState = null;
    this.metroState = null;
    for (const { osc } of this.activeOscs) {
      try {
        osc.stop();
      } catch {
        /* já parado */
      }
    }
    this.activeOscs.clear();
  }
}

/** Instância compartilhada para a sessão do aluno. */
export const audioEngine = new AudioEngine();
