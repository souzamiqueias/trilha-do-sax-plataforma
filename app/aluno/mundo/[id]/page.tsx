import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getStudentState, isLessonUnlocked } from '@/lib/progress';
import { WORLDS } from '@/lib/content';
import { Card, LevelBadge, ProgressBar, SectionTitle } from '@/components/ui';

export default async function MundoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const world = WORLDS.find((w) => w.id === Number(id));
  if (!world) notFound();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const state = await getStudentState(supabase, user.id);
  if (!state) redirect('/login');

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/aluno" className="text-sm font-bold text-plum-light underline">
          ← Voltar para a trilha
        </Link>
        <h1 className="mt-1 text-2xl font-extrabold">{world.name}</h1>
        <p className="text-muted">{world.description}</p>
      </div>
      <div className="flex flex-col gap-3">
        {world.lessons.map((lesson) => {
          const unlocked = isLessonUnlocked(lesson, state);
          const level = state.lessonLevels.get(lesson.id);
          const total = lesson.missions.length;
          const done = lesson.missions.filter((m) => state.missionsDone.has(m.id)).length;
          const missingPre = (lesson.prerequisites ?? []).filter(
            (p) => (state.competencyCounts.get(p.competency) ?? 0) < p.minMissions,
          );
          return (
            <Card key={lesson.id} className={unlocked ? '' : 'opacity-70'}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-extrabold text-ink">
                    Aula {lesson.number} — {lesson.title}
                  </p>
                  <p className="text-sm text-muted">{lesson.objective}</p>
                  <p className="mt-1 text-xs text-muted">Fontes: {lesson.source}</p>
                  <p className="mt-1 text-xs font-bold text-muted">
                    {done}/{total} missões
                  </p>
                  {missingPre.length > 0 && (
                    <p className="mt-1 text-xs font-bold text-amber-700">
                      Pré-requisito: complete mais missões de{' '}
                      {missingPre.map((p) => p.competency).join(', ')} para liberar.
                    </p>
                  )}
                </div>
                <LevelBadge level={level ?? null} />
              </div>
              <ProgressBar value={done} max={total} className="mt-2" />
              {unlocked ? (
                <Link
                  href={`/aluno/licao/${lesson.id}`}
                  className="mt-3 inline-block rounded-xl bg-plum px-4 py-2 font-extrabold text-white hover:bg-plum-dark"
                >
                  Abrir a lição →
                </Link>
              ) : (
                <p className="mt-3 text-sm font-bold text-muted">
                  🔒 Bloqueada — conclua a lição anterior (Prata) ou peça ao professor para liberar.
                </p>
              )}
            </Card>
          );
        })}
      </div>
      <SectionTitle>Como funciona o avanço</SectionTitle>
      <p className="text-sm text-muted">
        Cada lição tem 3 níveis: <strong>Bronze</strong> (missões registradas), <strong>Prata</strong>{' '}
        (quiz aprovado com 70% ou mais + gravação enviada) e <strong>Ouro</strong> (validação do professor na
        aula). A próxima lição abre quando a atual chega a Prata — ou quando o professor libera
        manualmente. O avanço é por domínio, nunca por data.
      </p>
    </div>
  );
}
