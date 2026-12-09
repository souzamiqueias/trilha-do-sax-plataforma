'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { completeMission } from '@/lib/actions';
import type { Lesson, Mission, QuizQuestionPublic } from '@/lib/types';
import ClapAlong from './ClapAlong';
import FingeringSequence from './FingeringDiagram';
import Quiz from './Quiz';
import Recorder from './Recorder';
import ReferencePlayer from './ReferencePlayer';
import { FigureLegend } from './RhythmFigures';
import SustainExercise from './SustainExercise';

/**
 * Executa uma missão: Ouvir → Praticar → Check.
 * A referência (áudio do professor ou tom sintetizado) aparece no topo
 * sempre que a missão tem sequência; abaixo, a atividade do tipo da missão.
 */
export default function MissionRunner({
  mission,
  lesson,
  instrument,
  studentId,
  hasConsent,
  referenceAudio,
  latestRecordingUrl,
  alreadyDone,
  mediaSlot,
}: {
  /**
   * A missão como o navegador a recebe: o quiz vem SEM gabarito e SEM
   * explicação (ver publicQuizQuestions). A página do servidor tira esses
   * campos antes de entregar a missão a este componente.
   */
  mission: Omit<Mission, 'quiz'> & { quiz?: QuizQuestionPublic[] };
  lesson: Lesson;
  instrument: 'alto' | 'tenor';
  studentId: string;
  hasConsent: boolean;
  referenceAudio: { url: string; label: string } | null;
  latestRecordingUrl: string | null;
  alreadyDone: boolean;
  /** Slot de mídia do professor (Server Component, passado pela página). */
  mediaSlot?: ReactNode;
}) {
  const [done, setDone] = useState(alreadyDone);
  const [saving, setSaving] = useState(false);
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  const finish = async (minutes = 5) => {
    setSaving(true);
    const res = await completeMission(mission.id, minutes);
    setSaving(false);
    if (res.ok) setDone(true);
  };

  const kindLabels: Record<string, string> = {
    listen: '👂 Ouvir',
    practice: '✅ Praticar',
    quiz: '📝 Quiz',
    record: '🎙️ Gravar',
    clap: '👏 Palmas',
    sustain: '🌬️ Sustentação',
    fingering: '🎷 Dedilhado',
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-sm font-bold text-stone-500">
          {lesson.title} · Aula {lesson.number} · {kindLabels[mission.kind]}
        </p>
        <h1 className="text-2xl font-extrabold text-stone-900">{mission.title}</h1>
        <p className="mt-1 text-stone-600">{mission.description}</p>
        <p className="mt-2 text-sm font-bold text-leaf-dark">
          {done ? '✅ Missão concluída' : `+${mission.xp} XP ao concluir`}
          {mission.reinforcement ? ' · missão de reforço' : ''}
        </p>
      </div>

      {mission.sequence && (
        <ReferencePlayer
          sequence={mission.sequence}
          instrument={instrument}
          initialBpm={mission.bpm ?? 60}
          referenceAudioUrl={referenceAudio?.url ?? null}
          referenceLabel={referenceAudio?.label ?? null}
          latestRecordingUrl={latestRecordingUrl}
        />
      )}

      {(mission.kind === 'listen' || mission.kind === 'practice') && lesson.id === 'l1' && mediaSlot}

      {mission.kind === 'listen' && !done && (
        <button
          onClick={() => finish(5)}
          disabled={saving}
          className="rounded-xl bg-leaf px-5 py-3 font-extrabold text-white hover:bg-leaf-dark disabled:opacity-50"
        >
          {saving ? 'Salvando…' : `Ouvi a referência — concluir (+${mission.xp} XP)`}
        </button>
      )}

      {mission.kind === 'practice' && mission.steps && (
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="mb-3 font-extrabold text-stone-800">Checklist de prática</p>
          {mission.steps.map((step, i) => (
            <label key={i} className="mb-2 flex cursor-pointer items-start gap-3 text-sm text-stone-700">
              <input
                type="checkbox"
                checked={!!checked[i]}
                onChange={(e) => setChecked((c) => ({ ...c, [i]: e.target.checked }))}
                className="mt-0.5 h-5 w-5 accent-[#58cc02]"
              />
              <span className={checked[i] ? 'line-through text-stone-400' : ''}>{step}</span>
            </label>
          ))}
          {!done && (
            <button
              onClick={() => finish(5)}
              disabled={saving || !mission.steps!.every((_, i) => checked[i])}
              className="mt-3 w-full rounded-xl bg-leaf px-5 py-3 font-extrabold text-white hover:bg-leaf-dark disabled:opacity-50"
            >
              {saving ? 'Salvando…' : `Pratiquei tudo — concluir (+${mission.xp} XP)`}
            </button>
          )}
        </div>
      )}

      {mission.kind === 'quiz' && mission.quiz && (
        <Quiz questions={mission.quiz} missionId={mission.id} onPassed={() => setDone(true)} />
      )}

      {mission.kind === 'record' && mission.recordCriteria && (
        <Recorder
          missionId={mission.id}
          studentId={studentId}
          criteria={mission.recordCriteria}
          hasConsent={hasConsent}
          onSubmitted={() => setDone(true)}
        />
      )}

      {mission.kind === 'clap' && mission.clap && (
        <>
          <FigureLegend kinds={['semibreve', 'pausa-semibreve', 'minima', 'pausa-minima', 'seminima']} />
          <ClapAlong
            beatsPerBar={mission.clap.beatsPerBar}
            bars={mission.clap.bars}
            bpm={mission.clap.bpm}
            description={mission.clap.description}
            clapBeats={mission.clap.clapBeats}
            onComplete={() => finish(5)}
          />
        </>
      )}

      {mission.kind === 'sustain' && mission.sustain && (
        <SustainExercise
          note={mission.sustain.note}
          octave={mission.sustain.octave}
          beats={mission.sustain.beats}
          bpm={mission.sustain.bpm}
          instrument={instrument}
          onComplete={() => finish(5)}
        />
      )}

      {mission.kind === 'fingering' && mission.fingeringNotes && (
        <>
          <FingeringSequence notes={mission.fingeringNotes} bpm={60} />
          {!done && (
            <button
              onClick={() => finish(5)}
              disabled={saving}
              className="rounded-xl bg-leaf px-5 py-3 font-extrabold text-white hover:bg-leaf-dark disabled:opacity-50"
            >
              {saving ? 'Salvando…' : `Pratiquei o dedilhado — concluir (+${mission.xp} XP)`}
            </button>
          )}
        </>
      )}

      {done && (
        <div className="rounded-2xl border border-leaf bg-leaf-light/50 p-4 text-center">
          <p className="font-extrabold text-green-900">✅ Missão concluída!</p>
          <a href={`/aluno/licao/${lesson.id}`} className="mt-1 inline-block font-bold text-green-800 underline">
            Voltar para a lição
          </a>
        </div>
      )}
    </div>
  );
}
