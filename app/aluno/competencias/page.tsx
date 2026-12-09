import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getStudentState, unlockedCompetencies } from '@/lib/progress';
import { COMPETENCIES } from '@/lib/content';
import { Card, ProgressBar, SectionTitle } from '@/components/ui';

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
        <p className="text-stone-600">
          As 61 aulas do Primeiro Ciclo continuam como currículo de referência — mas o seu progresso é por
          competência, com pré-requisitos definidos. Você pode avançar numa área enquanto reforça outra.
          O avanço é por domínio, nunca por data.
        </p>
        <p className="mt-1 text-sm font-bold text-stone-700">
          Atenção à diferença: concluir missões é <em>atividade</em>. A competência só conta como
          demonstrada quando o professor valida a lição (Ouro) — e como consolidada quando todas as
          lições daquela competência têm Ouro.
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
                ? 'Ainda não demonstrada — nenhuma lição com Ouro'
                : validated >= lessonTotal
                  ? '✓ Consolidada pelo professor'
                  : '✓ Demonstrada pelo professor';
          return (
            <Card key={c.id} className={isUnlocked ? '' : 'opacity-70'}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-extrabold text-stone-900">
                    {c.name} {!isUnlocked && '🔒'}
                  </p>
                  <p className="text-sm text-stone-600">{c.description}</p>
                  {c.requires && c.requires.length > 0 && (
                    <p className="mt-1 text-xs font-bold text-stone-500">
                      Pré-requisito:{' '}
                      {c.requires
                        .map((r) => COMPETENCIES.find((x) => x.id === r)?.name ?? r)
                        .join(' + ')}
                      {missing.length > 0 &&
                        ` — falta concluir ao menos 1 missão de ${missing
                          .map((r) => COMPETENCIES.find((x) => x.id === r)?.name ?? r)
                          .join(', ')}.`}
                    </p>
                  )}
                </div>
                <span className="text-sm font-bold text-stone-600">
                  {done}/{total} missões
                </span>
              </div>
              <ProgressBar value={done} max={total} className="mt-2" />
              <p className="mt-2 text-sm text-stone-700">
                <span className="font-bold">Atividades concluídas:</span> {done} de {total} missões
              </p>
              <p className="text-sm text-stone-700">
                <span className="font-bold">Validação do professor:</span>{' '}
                {lessonTotal > 0 ? `${validated} de ${lessonTotal} lições com Ouro — ` : ''}
                {validatedLabel}
              </p>
            </Card>
          );
        })}
      </div>
      <SectionTitle>Como ler este mapa</SectionTitle>
      <p className="text-sm text-stone-600">
        A barra mostra as <strong>atividades concluídas</strong> (missões feitas). A linha de validação
        mostra as <strong>competências demonstradas</strong>: cada lição com Ouro (validada pelo professor
        na aula) demonstra as competências que ela trabalha. Com Ouro em todas as lições da competência,
        ela passa a <strong>consolidada</strong>. Cada missão trabalha 1 ou 2 competências. Quando você
        trava numa dificuldade repetida (por exemplo, a troca Dó–Si), o app sugere 3 exercícios
        progressivos de reforço — e o professor vê onde você está travando no painel dele.
      </p>
    </div>
  );
}
