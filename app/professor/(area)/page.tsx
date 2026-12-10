import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getStudentState } from '@/lib/progress';
import { ALL_LESSONS } from '@/lib/content';
import { Card, LevelBadge, SectionTitle } from '@/components/ui';

export default async function ProfessorHome() {
  const supabase = await createClient();
  const { data: students } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'student')
    .order('created_at', { ascending: true });

  const rows = [];
  for (const s of (students ?? []) as { id: string; name: string; email: string; instrument: string | null }[]) {
    const state = await getStudentState(supabase, s.id);
    const { count: pending } = await supabase
      .from('recordings')
      .select('id', { count: 'exact', head: true })
      .eq('student_id', s.id)
      .eq('status', 'pending');
    const currentLesson = state
      ? ALL_LESSONS.find((l) => state.lessonLevels.get(l.id) !== 'ouro')
      : undefined;
    rows.push({ student: s, state, pending: pending ?? 0, currentLesson });
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-extrabold">Seus alunos</h1>
        <p className="text-stone-600">
          Trilha individual por aluno: o que cada um praticou, onde está travando, o que precisa de reforço
          e o que ensinar na próxima aula.
        </p>
      </div>

      {rows.length === 0 && (
        <Card>
          <p className="font-bold">Nenhum aluno ainda.</p>
          <p className="text-sm text-stone-600">
            Quando um aluno criar conta em <span className="font-mono">/cadastro</span>, ele aparece aqui.
          </p>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        {rows.map(({ student, state, pending, currentLesson }) => (
          <Link key={student.id} href={`/professor/aluno/${student.id}`}>
            <Card className="transition hover:border-stone-400">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-extrabold text-stone-900">
                    {student.name || student.email} {student.instrument ? `· sax ${student.instrument}` : ''}
                  </p>
                  <p className="text-sm text-stone-600">
                    {state ? (
                      <>
                        ⭐ {state.xpTotal} XP · 🔥 {state.streak} {state.streak === 1 ? 'dia' : 'dias'} ·{' '}
                        {currentLesson
                          ? `na Aula ${currentLesson.number} — ${currentLesson.title}`
                          : 'Ciclo 1 concluído 🎉'}
                      </>
                    ) : (
                      'Sem progresso registrado ainda.'
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {pending > 0 && (
                    <span className="rounded-full bg-honey/20 px-2 py-0.5 text-xs font-bold text-amber-800">
                      {pending} {pending === 1 ? 'gravação' : 'gravações'} aguardando
                    </span>
                  )}
                  {currentLesson && <LevelBadge level={state?.lessonLevels.get(currentLesson.id) ?? null} />}
                  <span className="text-xl">▶</span>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>

      <SectionTitle>Atalhos</SectionTitle>
      <div className="flex flex-wrap gap-2">
        <Link href="/professor/audios" className="rounded-xl bg-stone-900 px-4 py-3 font-extrabold text-white">
          🎙️ Enviar áudio/vídeo de referência
        </Link>
      </div>
    </div>
  );
}
