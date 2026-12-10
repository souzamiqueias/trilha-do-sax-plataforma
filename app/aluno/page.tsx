import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getStudentState } from '@/lib/progress';
import { WORLDS, COMPETENCIES, CURRICULUM_REFERENCE } from '@/lib/content';
import { XP } from '@/lib/gamification';
import { Card, ProgressBar, SectionTitle } from '@/components/ui';
import InstrumentSwitcher from '@/components/InstrumentSwitcher';
import DismissRecommendationButton from '@/components/DismissRecommendationButton';

export default async function AlunoHome() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const state = await getStudentState(supabase, user.id);
  if (!state) redirect('/login');

  const { data: recs } = await supabase
    .from('recommendations')
    .select('*')
    .eq('student_id', user.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(5);

  // (O instrumento é exibido pelo seletor abaixo, que lê state.profile.instrument.)

  // Próxima lição: a primeira com missões incompletas. Uma ação clara por vez.
  const allLessons = WORLDS.flatMap((w) => w.lessons);
  const nextLesson = allLessons.find((lesson) =>
    lesson.missions.some((m) => !state.missionsDone.has(m.id)),
  );
  const nextDone = nextLesson
    ? nextLesson.missions.filter((m) => state.missionsDone.has(m.id)).length
    : 0;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Olá, {state.profile.name || 'saxofonista'}! 👋</h1>
        <div className="mt-3">
          <InstrumentSwitcher current={state.profile.instrument} />
        </div>
      </div>

      {nextLesson ? (
        <Link
          href={`/aluno/licao/${nextLesson.id}`}
          className="block rounded-3xl bg-plum px-5 py-4 shadow-lg shadow-plum/30 transition hover:bg-plum-dark"
        >
          <p className="text-xs font-bold uppercase tracking-wide text-plum-light">Continuar</p>
          <p className="mt-0.5 text-lg font-extrabold text-white">▶ {nextLesson.title}</p>
          <p className="text-sm text-plum-light">
            {nextDone}/{nextLesson.missions.length} missões feitas
          </p>
        </Link>
      ) : (
        <Link
          href="/aluno/pratica"
          className="block rounded-3xl bg-plum px-5 py-4 shadow-lg shadow-plum/30 transition hover:bg-plum-dark"
        >
          <p className="text-lg font-extrabold text-white">🎉 Trilha concluída!</p>
          <p className="text-sm text-plum-light">Continue na prática livre</p>
        </Link>
      )}

      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4 text-center">
          <p className="text-2xl font-extrabold text-gold">⭐ {state.xpTotal}</p>
          <p className="text-xs font-bold text-muted">XP total</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-2xl font-extrabold text-red-400">🔥 {state.streak}</p>
          <p className="text-xs font-bold text-muted">
            {state.streak === 1 ? 'dia seguido' : 'dias seguidos'}
          </p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-2xl font-extrabold text-sky">⏱️ {state.minutesToday} min</p>
          <p className="text-xs font-bold text-muted">praticados hoje</p>
        </Card>
      </div>

      <Card>
        <div className="mb-2 flex items-center justify-between">
          <span className="font-extrabold text-ink">Meta diária: {XP.dailyGoal} XP</span>
          <span className="text-sm font-bold text-muted">
            {state.xpToday}/{XP.dailyGoal} XP hoje
          </span>
        </div>
        <ProgressBar value={state.xpToday} max={XP.dailyGoal} />
      </Card>

      {recs && recs.length > 0 && (
        <Card className="border-sky/40 bg-sky/10">
          <SectionTitle>💡 Reforço sugerido para você</SectionTitle>
          {recs.map((r: { id: string; title: string; body: string }) => (
            <div key={r.id} className="mb-3 rounded-2xl border border-line bg-surface-2 p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="font-extrabold text-ink">{r.title}</p>
                <DismissRecommendationButton id={r.id} />
              </div>
              <p className="mt-1 whitespace-pre-line text-sm text-muted">{r.body}</p>
            </div>
          ))}
        </Card>
      )}

      <div>
        <SectionTitle>🗺️ Sua trilha — Mundos 0 e 1</SectionTitle>
        <div className="flex flex-col gap-3">
          {WORLDS.map((world) => {
            const total = world.lessons.flatMap((l) => l.missions).length;
            const done = world.lessons
              .flatMap((l) => l.missions)
              .filter((m) => state.missionsDone.has(m.id)).length;
            return (
              <Link key={world.id} href={`/aluno/mundo/${world.id}`}>
                <Card className="transition hover:border-plum">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-extrabold text-ink">{world.name}</p>
                      <p className="text-sm text-muted">{world.description}</p>
                      <p className="mt-1 text-xs font-bold text-muted">
                        {world.lessons.length} aulas · {done}/{total} missões
                      </p>
                    </div>
                    <span className="text-2xl text-plum-light">▶</span>
                  </div>
                  <ProgressBar value={done} max={total} className="mt-3" />
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      <Link href="/aluno/competencias">
        <Card className="flex items-center justify-between transition hover:border-plum">
          <div>
            <p className="font-extrabold text-ink">🧭 Mapa de competências</p>
            <p className="text-sm text-muted">
              {COMPETENCIES.length} áreas · veja seu domínio e os pré-requisitos
            </p>
          </div>
          <span className="text-xl text-plum-light">→</span>
        </Card>
      </Link>

      <p className="text-center text-xs text-muted">
        {CURRICULUM_REFERENCE.mvpLessons} aulas prontas · o avanço é por domínio, nunca por data.
      </p>
    </div>
  );
}
