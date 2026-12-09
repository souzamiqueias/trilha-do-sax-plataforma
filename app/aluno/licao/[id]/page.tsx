import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getStudentState, isLessonUnlocked } from '@/lib/progress';
import { getLesson } from '@/lib/content';
import { Card, LevelBadge, Notice, SectionTitle } from '@/components/ui';

const KIND_LABELS: Record<string, string> = {
  listen: '👂 Ouvir',
  practice: '✅ Praticar',
  quiz: '📝 Quiz',
  record: '🎙️ Gravar',
  clap: '👏 Palmas',
  sustain: '🌬️ Sustentação',
  fingering: '🎷 Dedilhado',
};

export default async function LicaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lesson = getLesson(id);
  if (!lesson) notFound();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const state = await getStudentState(supabase, user.id);
  if (!state) redirect('/login');
  const unlocked = isLessonUnlocked(lesson, state);
  const level = state.lessonLevels.get(lesson.id);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href={`/aluno/mundo/${lesson.world}`} className="text-sm font-bold text-leaf-dark underline">
          ← Voltar ao mundo
        </Link>
        <div className="mt-1 flex items-center gap-2">
          <h1 className="text-2xl font-extrabold">
            Aula {lesson.number} — {lesson.title}
          </h1>
          <LevelBadge level={level ?? null} />
        </div>
        <p className="mt-1 text-stone-600">{lesson.objective}</p>
        <p className="mt-1 text-xs text-stone-500">Fontes: {lesson.source}</p>
      </div>

      {!unlocked && (
        <Notice>
          Esta lição está bloqueada. Conclua a lição anterior até Prata (quiz aprovado com 70% ou mais + gravação enviada) ou
          peça ao professor para liberar manualmente.
        </Notice>
      )}

      <Card>
        <SectionTitle>🏫 Na aula presencial</SectionTitle>
        <p className="text-sm text-stone-700">{lesson.inPerson}</p>
        <p className="mt-2 text-xs text-stone-500">
          O app é o treino entre as aulas; a aula é onde o professor corrige som, embocadura e postura.
        </p>
      </Card>

      <div>
        <SectionTitle>🎯 Missões desta lição (5–10 min cada)</SectionTitle>
        <div className="flex flex-col gap-3">
          {lesson.missions.map((mission) => {
            const done = state.missionsDone.has(mission.id);
            return (
              <Card key={mission.id} className={done ? 'border-leaf' : ''}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-extrabold text-stone-900">
                      {KIND_LABELS[mission.kind]} — {mission.title}
                      {mission.reinforcement ? ' (reforço)' : ''}
                    </p>
                    <p className="text-sm text-stone-600">{mission.description}</p>
                    <p className="mt-1 text-xs font-bold text-stone-500">
                      +{mission.xp} XP · {mission.competencies.join(' · ')}
                    </p>
                  </div>
                  <span className="text-xl">{done ? '✅' : '○'}</span>
                </div>
                {unlocked && (
                  <Link
                    href={`/aluno/missao/${mission.id}`}
                    className="mt-3 inline-block rounded-xl bg-leaf px-4 py-2 font-extrabold text-white hover:bg-leaf-dark"
                  >
                    {done ? 'Revisar missão' : 'Começar missão →'}
                  </Link>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
