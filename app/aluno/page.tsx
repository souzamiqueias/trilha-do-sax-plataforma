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

  const instrument = state.profile.instrument ?? 'alto';

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold">Olá, {state.profile.name || 'saxofonista'}! 👋</h1>
        <p className="text-stone-600">
          Sua trilha: {CURRICULUM_REFERENCE.mvpLessons} aulas dos Mundos 0 e 1 prontas. O avanço é por
          domínio, nunca por data.
        </p>
        <div className="mt-2">
          <InstrumentSwitcher current={state.profile.instrument} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4 text-center">
          <p className="text-2xl font-extrabold text-honey">⭐ {state.xpTotal}</p>
          <p className="text-xs font-bold text-stone-500">XP total</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-2xl font-extrabold text-red-500">🔥 {state.streak}</p>
          <p className="text-xs font-bold text-stone-500">
            {state.streak === 1 ? 'dia seguido' : 'dias seguidos'}
          </p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-2xl font-extrabold text-sky">⏱️ {state.minutesToday} min</p>
          <p className="text-xs font-bold text-stone-500">praticados hoje</p>
        </Card>
      </div>

      <Card>
        <div className="mb-1 flex items-center justify-between">
          <span className="font-extrabold">Meta diária: {XP.dailyGoal} XP</span>
          <span className="text-sm font-bold text-stone-600">
            {state.xpToday}/{XP.dailyGoal} XP hoje
          </span>
        </div>
        <ProgressBar value={state.xpToday} max={XP.dailyGoal} />
        <p className="mt-1 text-xs text-stone-500">
          ≈ 3 missões por dia (10–15 min). Missão = 20 XP · lição completa = +40 XP · reforço = 10 XP ·
          prática livre = 10 XP/dia.
        </p>
      </Card>

      {recs && recs.length > 0 && (
        <Card className="border-sky/40 bg-sky/5">
          <SectionTitle>💡 Reforço sugerido para você</SectionTitle>
          {recs.map((r: { id: string; title: string; body: string }) => (
            <div key={r.id} className="mb-3 rounded-xl border border-sky/30 bg-white p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="font-extrabold text-stone-800">{r.title}</p>
                <DismissRecommendationButton id={r.id} />
              </div>
              <p className="mt-1 whitespace-pre-line text-sm text-stone-600">{r.body}</p>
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
                <Card className="transition hover:border-leaf">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-extrabold text-stone-900">{world.name}</p>
                      <p className="text-sm text-stone-600">{world.description}</p>
                      <p className="mt-1 text-xs font-bold text-stone-500">
                        {world.lessons.length} aulas · {done}/{total} missões · instrumento: sax{' '}
                        {instrument}
                      </p>
                    </div>
                    <span className="text-2xl">▶</span>
                  </div>
                  <ProgressBar value={done} max={total} className="mt-2" />
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      <Card>
        <SectionTitle>🧭 Mapa de competências</SectionTitle>
        <div className="flex flex-col gap-2">
          {COMPETENCIES.map((c) => {
            const done = state.competencyCounts.get(c.id) ?? 0;
            const total = state.competencyTotals.get(c.id) ?? 0;
            return (
              <div key={c.id}>
                <div className="flex justify-between text-sm">
                  <span className="font-bold text-stone-700">{c.name}</span>
                  <span className="text-stone-500">
                    {done}/{total} missões
                  </span>
                </div>
                <ProgressBar value={done} max={total} />
              </div>
            );
          })}
        </div>
        <Link href="/aluno/competencias" className="mt-3 inline-block font-bold text-leaf-dark underline">
          Ver o mapa completo e os pré-requisitos →
        </Link>
      </Card>

      <p className="text-center text-xs text-stone-400">
        Lembrete: o app não avalia sua afinação ou ritmo sozinho — quem valida o domínio é o professor, na
        aula. A gravação é para você se ouvir e para o professor ouvir depois.
      </p>
    </div>
  );
}
