'use client';

import { useState } from 'react';
import {
  addObservation,
  approveRecording,
  generateLessonSummaryDraft,
  manualUnlock,
  requestRevision,
  saveLessonSummary,
  validateMastery,
} from '@/lib/actions';
import type { LessonLevel } from '@/lib/types';
import { LevelBadge } from './ui';

export interface PanelRecording {
  id: string;
  missionTitle: string;
  status: string;
  audioUrl: string;
  selfAssessment: { criteria: Record<string, number>; note: string } | null;
  teacherFeedback: string | null;
  createdAt: string;
}

export interface PanelLesson {
  id: string;
  number: number;
  title: string;
  level: LessonLevel;
  unlocked: boolean;
}

export default function TeacherStudentPanel({
  studentId,
  studentName,
  lessons,
  recordings,
  notes,
  recommendations,
  difficulties,
}: {
  studentId: string;
  studentName: string;
  lessons: PanelLesson[];
  recordings: PanelRecording[];
  notes: { id: string; kind: string; content: string; createdAt: string }[];
  recommendations: { id: string; title: string; body: string }[];
  difficulties: { key: string; count: number }[];
}) {
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [revisionFor, setRevisionFor] = useState<string | null>(null);
  const [observation, setObservation] = useState('');
  const [summaryDraft, setSummaryDraft] = useState('');
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');

  const run = async (key: string, fn: () => Promise<{ ok: boolean }>, okMsg: string) => {
    setBusy(key);
    setMsg('');
    const res = await fn();
    setBusy('');
    setMsg(res.ok ? okMsg : 'Não consegui salvar. Tente de novo.');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Gravações */}
      <section>
        <h2 className="mb-3 text-lg font-extrabold">🎙️ Gravações do aluno</h2>
        {recordings.length === 0 && (
          <p className="text-sm text-stone-600">Nenhuma gravação enviada ainda.</p>
        )}
        <div className="flex flex-col gap-3">
          {recordings.map((r) => (
            <div key={r.id} className="rounded-2xl border border-stone-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-extrabold">{r.missionTitle}</p>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                    r.status === 'approved'
                      ? 'bg-leaf-light/70 text-green-800'
                      : r.status === 'revision'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-stone-200 text-stone-700'
                  }`}
                >
                  {r.status === 'approved' ? 'Aprovada' : r.status === 'revision' ? 'Revisão pedida' : 'Aguardando'}
                </span>
              </div>
              <p className="text-xs text-stone-500">{new Date(r.createdAt).toLocaleString('pt-BR')}</p>
              <audio src={r.audioUrl} controls className="mt-2 w-full" />
              {r.selfAssessment && (
                <div className="mt-2 text-sm text-stone-700">
                  <p className="font-bold">Autoavaliação do aluno:</p>
                  {Object.entries(r.selfAssessment.criteria).map(([k, v]) => (
                    <p key={k}>
                      {k}: {'★'.repeat(v)}
                      {'☆'.repeat(5 - v)}
                    </p>
                  ))}
                  {r.selfAssessment.note && <p className="italic">“{r.selfAssessment.note}”</p>}
                </div>
              )}
              {r.teacherFeedback && (
                <p className="mt-2 text-sm text-amber-800">Seu retorno: {r.teacherFeedback}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => run(`ap-${r.id}`, () => approveRecording(r.id), 'Gravação aprovada.')}
                  disabled={busy === `ap-${r.id}`}
                  className="rounded-xl bg-leaf px-4 py-2 font-extrabold text-white hover:bg-leaf-dark disabled:opacity-50"
                >
                  ✅ Aprovar
                </button>
                <button
                  onClick={() => setRevisionFor(revisionFor === r.id ? null : r.id)}
                  className="rounded-xl bg-amber-500 px-4 py-2 font-extrabold text-white hover:bg-amber-600"
                >
                  Pedir revisão
                </button>
              </div>
              {revisionFor === r.id && (
                <div className="mt-2">
                  <textarea
                    value={feedback[r.id] ?? ''}
                    onChange={(e) => setFeedback((f) => ({ ...f, [r.id]: e.target.value }))}
                    placeholder="O que precisa melhorar? (ex.: o Dó grave falhou — mais ar, devagar e cheio)"
                    className="w-full rounded-xl border border-stone-300 p-3 text-sm"
                    rows={2}
                  />
                  <button
                    onClick={() =>
                      run(`rv-${r.id}`, () => requestRevision(r.id, feedback[r.id] ?? ''), 'Revisão pedida.')
                    }
                    disabled={busy === `rv-${r.id}` || !(feedback[r.id] ?? '').trim()}
                    className="mt-2 rounded-xl bg-amber-500 px-4 py-2 font-extrabold text-white disabled:opacity-50"
                  >
                    Enviar pedido de revisão
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Lições: validação e liberação */}
      <section>
        <h2 className="mb-3 text-lg font-extrabold">📚 Lições — validar domínio e liberar</h2>
        <div className="flex flex-col gap-2">
          {lessons.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white p-3">
              <div className="flex items-center gap-2">
                <span className="font-bold">
                  Aula {l.number} — {l.title}
                </span>
                <LevelBadge level={l.level} />
                {!l.unlocked && <span className="text-xs font-bold text-stone-500">🔒 bloqueada</span>}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => run(`val-${l.id}`, () => validateMastery(studentId, l.id), 'Domínio validado (Ouro).')}
                  disabled={busy === `val-${l.id}` || l.level === 'ouro'}
                  className="rounded-xl bg-yellow-500 px-3 py-2 text-sm font-extrabold text-white hover:bg-yellow-600 disabled:opacity-50"
                >
                  🥇 Validar domínio (Ouro)
                </button>
                <button
                  onClick={() => run(`un-${l.id}`, () => manualUnlock(studentId, l.id), 'Lição liberada manualmente.')}
                  disabled={busy === `un-${l.id}` || l.unlocked}
                  className="rounded-xl bg-stone-800 px-3 py-2 text-sm font-extrabold text-white hover:bg-stone-700 disabled:opacity-50"
                >
                  🔓 Liberar manualmente
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Dificuldades e recomendações */}
      {(difficulties.length > 0 || recommendations.length > 0) && (
        <section>
          <h2 className="mb-3 text-lg font-extrabold">💡 Dificuldades e reforços sugeridos</h2>
          {difficulties.length > 0 && (
            <p className="mb-2 text-sm text-stone-700">
              Dificuldades repetidas: {difficulties.map((d) => `${d.key} (${d.count}x)`).join(', ')}.
            </p>
          )}
          {recommendations.map((r) => (
            <div key={r.id} className="mb-2 rounded-xl border border-sky/30 bg-sky/5 p-3">
              <p className="font-extrabold">{r.title}</p>
              <p className="whitespace-pre-line text-sm text-stone-600">{r.body}</p>
            </div>
          ))}
        </section>
      )}

      {/* Observação rápida */}
      <section>
        <h2 className="mb-3 text-lg font-extrabold">📝 Observação rápida (durante a aula)</h2>
        <textarea
          value={observation}
          onChange={(e) => setObservation(e.target.value)}
          placeholder="Ex.: embocadura melhorou; Dó grave ainda falha quando o ar acaba; trouxe a música que ela citou na Aula 1."
          className="w-full rounded-xl border border-stone-300 p-3 text-sm"
          rows={3}
        />
        <button
          onClick={async () => {
            await run('obs', () => addObservation(studentId, observation), 'Observação salva.');
            setObservation('');
          }}
          disabled={busy === 'obs' || !observation.trim()}
          className="mt-2 rounded-xl bg-stone-900 px-4 py-2 font-extrabold text-white disabled:opacity-50"
        >
          Salvar observação
        </button>
      </section>

      {/* Rascunho pós-aula */}
      <section>
        <h2 className="mb-3 text-lg font-extrabold">📋 Rascunho pós-aula</h2>
        {!summaryOpen ? (
          <button
            onClick={async () => {
              setBusy('draft');
              const res = await generateLessonSummaryDraft(studentId);
              setBusy('');
              if (res.ok) {
                setSummaryDraft(res.draft);
                setSummaryOpen(true);
              }
            }}
            disabled={busy === 'draft'}
            className="rounded-xl bg-sky px-4 py-2 font-extrabold text-white hover:opacity-90 disabled:opacity-50"
          >
            {busy === 'draft' ? 'Gerando…' : 'Gerar rascunho pós-aula'}
          </button>
        ) : (
          <>
            <p className="mb-2 text-sm text-stone-600">
              Rascunho gerado a partir da atividade real do aluno — edite antes de salvar.
            </p>
            <textarea
              value={summaryDraft}
              onChange={(e) => setSummaryDraft(e.target.value)}
              className="w-full rounded-xl border border-stone-300 p-3 font-mono text-sm"
              rows={14}
            />
            <div className="mt-2 flex gap-2">
              <button
                onClick={async () => {
                  await run('sum', () => saveLessonSummary(studentId, summaryDraft), 'Resumo pós-aula salvo.');
                  setSummaryOpen(false);
                }}
                disabled={busy === 'sum' || !summaryDraft.trim()}
                className="rounded-xl bg-leaf px-4 py-2 font-extrabold text-white hover:bg-leaf-dark disabled:opacity-50"
              >
                Salvar resumo
              </button>
              <button
                onClick={() => setSummaryOpen(false)}
                className="rounded-xl bg-stone-200 px-4 py-2 font-extrabold text-stone-700"
              >
                Descartar
              </button>
            </div>
          </>
        )}
      </section>

      {/* Histórico */}
      <section>
        <h2 className="mb-3 text-lg font-extrabold">🕘 Histórico do aluno</h2>
        {notes.length === 0 && <p className="text-sm text-stone-600">Nenhum registro ainda.</p>}
        <div className="flex flex-col gap-2">
          {notes.map((n) => (
            <div key={n.id} className="rounded-2xl border border-stone-200 bg-white p-3">
              <p className="text-xs font-bold text-stone-500">
                {n.kind === 'lesson_summary' ? '📋 Resumo pós-aula' : '📝 Observação'} ·{' '}
                {new Date(n.createdAt).toLocaleString('pt-BR')}
              </p>
              <p className="mt-1 whitespace-pre-line text-sm text-stone-700">{n.content}</p>
            </div>
          ))}
        </div>
      </section>

      {msg && <p className="rounded-xl bg-leaf-light/60 p-3 text-sm font-bold text-green-900">{msg}</p>}
      <p className="text-xs text-stone-500">
        Aluno: {studentName} · O Ouro de cada lição só é dado com a sua validação — o app nunca valida
        domínio sozinho.
      </p>
    </div>
  );
}
