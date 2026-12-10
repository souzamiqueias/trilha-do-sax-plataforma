import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getStudentState, unlockedCompetencies } from '@/lib/progress';
import { COMPETENCIES } from '@/lib/content';
import { Card, ProgressBar } from '@/components/ui';

export default async function CompetenciasPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const state = await getStudentState(supabase, user.id);
  if (!state) redirect('/login');
  const unlocked = unlockedCompetencies(state);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-extrabold">🧭 Mapa de competências</h1>
        <p className="text-muted">
          Seu progresso é por competência. O avanço é por domínio, nunca por data.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        {COMPETENCIES.map((c) => {
          const done = state.competencyCounts.get(c.id) ?? 0;
          const total = state.competencyTotals.get(c.id) ?? 0;
          const validated = state.competencyValidatedLessons.get(c.id) ?? 0;
          const lessonTotal = state.competencyLessonTotals.get(c.id) ?? 0;
          const isUnlocked = unlocked.includes(c.id);
          const missing = (c.requires ?? []).filter((r) => (state.competencyCounts.get(r) ?? 0) < 1);
          const validatedLabel =
            lessonTotal === 0
              ? 'Ainda sem lições neste ciclo'
              : validated === 0
                ? 'Ainda sem Ouro'
                : validated >= lessonTotal
                  ? '✓ Consolidada'
                  : '✓ Demonstrada';
          return (
            <Card key={c.id} className={isUnlocked ? '' : 'opacity-70'}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-extrabold text-ink">
                    {c.name} {!isUnlocked && '🔒'}
                  </p>
                  <p className="text-sm text-muted">{c.description}</p>
                  {c.requires && c.requires.length > 0 && (
                    <p className="mt-1 text-xs font-bold text-muted">
                      Pré-requisito:{' '}
                      {c.requires
                        .map((r) => COMPETENCIES.find((x) => x.id === r)?.name ?? r)
                        .join(' + ')}
                      {missing.length > 0 &&
                        ` — falta 1 missão de ${missing
                          .map((r) => COMPETENCIES.find((x) => x.id === r)?.name ?? r)
                          .join(', ')}.`}
                    </p>
                  )}
                </div>
                <span className="text-sm font-bold text-muted">
                  {done}/{total} missões
                </span>
              </div>
              <ProgressBar value={done} max={total} className="mt-2" />
              <p className="mt-2 text-sm text-ink">
                <span className="font-bold">Validação do professor:</span>{' '}
                {lessonTotal > 0 ? `${validated}/${lessonTotal} lições com Ouro — ` : ''}
                {validatedLabel}
              </p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
