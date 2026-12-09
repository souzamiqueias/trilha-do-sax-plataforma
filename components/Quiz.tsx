'use client';

import { useState } from 'react';
import { submitQuiz } from '@/lib/actions';
import type { QuizQuestionPublic } from '@/lib/types';

/**
 * Quiz com correção no servidor, só depois do envio.
 * O navegador recebe as perguntas SEM gabarito e SEM explicação: nada de
 * ✅/❌ na hora de clicar — o aluno responde, envia, e aí sim vê a correção
 * pergunta por pergunta, com a explicação. Pode refazer livremente depois
 * de passado. Precisa de 70% para passar.
 */
export default function Quiz({
  questions,
  missionId,
  onPassed,
}: {
  questions: QuizQuestionPublic[];
  missionId: string;
  onPassed?: () => void;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<{
    score: number;
    passed: boolean;
    feedback: { questionId: string; correct: boolean; explanation: string }[];
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const answered = Object.keys(answers).length;

  const submit = async () => {
    setSaving(true);
    setError('');
    // O cliente envia só as respostas: a correção é feita no servidor e a
    // explicação volta junto com o resultado, nunca antes.
    const res = await submitQuiz(missionId, answers);
    setSaving(false);
    if (!res.ok) {
      setError('Não consegui enviar o quiz. Tente de novo.');
      return;
    }
    setResult({ score: res.score, passed: res.passed, feedback: res.feedback });
    if (res.passed) onPassed?.();
  };

  const reset = () => {
    setAnswers({});
    setResult(null);
  };

  const feedbackFor = (questionId: string) =>
    result?.feedback.find((f) => f.questionId === questionId);

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4">
      <p className="mb-1 font-extrabold text-stone-800">Quiz — correção automática</p>
      <p className="mb-4 text-sm text-stone-600">
        Responda todas as perguntas e envie: a correção aparece depois do envio, pergunta por
        pergunta. Precisa de 70% para passar — e você pode refazer quantas vezes quiser.
      </p>
      {questions.map((q, qi) => {
        const selected = answers[q.id];
        const fb = feedbackFor(q.id);
        return (
          <div key={q.id} className="mb-5">
            <p className="mb-2 font-bold text-stone-800">
              {qi + 1}. {q.question}
            </p>
            <div className="flex flex-col gap-2">
              {q.options.map((opt, oi) => {
                const chosen = selected === oi;
                // Antes do envio: a escolha só marca, sem dizer se está certa.
                // Depois do envio: a opção certa fica verde e a escolhida errada, vermelha.
                const style = result
                  ? fb?.correct && chosen
                    ? 'border-leaf bg-leaf-light/60'
                    : chosen
                      ? 'border-red-400 bg-red-50'
                      : 'border-stone-200 bg-white'
                  : chosen
                    ? 'border-stone-800 bg-stone-100'
                    : 'border-stone-200 bg-white hover:border-stone-400';
                return (
                  <button
                    key={oi}
                    disabled={result !== null}
                    onClick={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
                    className={`rounded-xl border-2 px-4 py-2.5 text-left text-sm font-bold ${style}`}
                  >
                    {opt}
                    {result && fb?.correct && chosen ? ' ✅' : ''}
                    {result && fb && !fb.correct && chosen ? ' ❌' : ''}
                  </button>
                );
              })}
            </div>
            {fb && (
              <p className={`mt-2 text-sm ${fb.correct ? 'text-green-700' : 'text-red-700'}`}>
                {fb.correct ? 'Certo. ' : 'Não foi essa. '}
                {fb.explanation}
              </p>
            )}
          </div>
        );
      })}
      {error && <p className="mb-3 text-sm font-bold text-red-600">{error}</p>}
      {result ? (
        <div
          className={`rounded-xl p-4 ${result.passed ? 'bg-leaf-light/60' : 'bg-amber-50 border border-amber-300'}`}
        >
          <p className="font-extrabold">
            {result.passed
              ? `✅ Você passou! ${result.score}/${questions.length} — missão concluída (+20 XP).`
              : `Você acertou ${result.score}/${questions.length}. Precisa de 70% — revise as explicações e tente de novo.`}
          </p>
          <button
            onClick={reset}
            className="mt-3 rounded-xl bg-stone-800 px-4 py-2 font-bold text-white"
          >
            Refazer o quiz
          </button>
        </div>
      ) : (
        <button
          onClick={submit}
          disabled={answered < questions.length || saving}
          className="w-full rounded-xl bg-leaf px-5 py-3 font-extrabold text-white hover:bg-leaf-dark disabled:opacity-50"
        >
          {saving ? 'Enviando…' : `Enviar respostas (${answered}/${questions.length})`}
        </button>
      )}
    </div>
  );
}
