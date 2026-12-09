import type { SupabaseClient } from '@supabase/supabase-js';
import { ALL_LESSONS, COMPETENCIES, getLesson } from './content';
import { calcStreak, todayKey } from './gamification';
import type { CompetencyId, Lesson, LessonLevel, Profile } from './types';

export interface StudentState {
  profile: Profile;
  xpTotal: number;
  xpToday: number;
  streak: number;
  practicedDays: string[];
  minutesToday: number;
  missionsDone: Set<string>;
  quizPassed: Set<string>;
  recordingsSubmitted: Set<string>;
  validations: Set<string>;
  unlocks: Set<string>;
  competencyCounts: Map<CompetencyId, number>;
  lessonLevels: Map<string, LessonLevel>;
  /** Missões concluídas por competência (para o mapa). */
  competencyTotals: Map<CompetencyId, number>;
  /**
   * Competências DEMONSTRADAS: nº de lições com Ouro (validação do professor)
   * que trabalham a competência. Concluir missões é atividade; a competência
   * só conta como demonstrada quando o professor valida a lição.
   */
  competencyValidatedLessons: Map<CompetencyId, number>;
  /** Total de lições do MVP que trabalham cada competência. */
  competencyLessonTotals: Map<CompetencyId, number>;
}

export async function getProfile(supabase: SupabaseClient, userId: string): Promise<Profile | null> {
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
  return (data as Profile | null) ?? null;
}

/** Nível da lição: Bronze = missões registradas; Prata = quiz aprovado (70% ou mais) + gravação enviada; Ouro = validação do professor. */
export function computeLessonLevel(
  lesson: Lesson,
  missionsDone: Set<string>,
  quizPassed: Set<string>,
  recordingsSubmitted: Set<string>,
  validations: Set<string>,
): LessonLevel {
  if (validations.has(lesson.id)) return 'ouro';
  const allDone = lesson.missions.every((m) => missionsDone.has(m.id));
  if (!allDone) return null;
  const quizOk = lesson.missions
    .filter((m) => m.kind === 'quiz')
    .every((m) => quizPassed.has(m.id));
  const recordOk = lesson.missions
    .filter((m) => m.kind === 'record')
    .every((m) => recordingsSubmitted.has(m.id));
  if (quizOk && recordOk) return 'prata';
  return 'bronze';
}

export async function getStudentState(
  supabase: SupabaseClient,
  studentId: string,
): Promise<StudentState | null> {
  const profile = await getProfile(supabase, studentId);
  if (!profile) return null;

  const today = todayKey();
  const [xpRes, daysRes, mpRes, quizRes, recRes, valRes, unRes] = await Promise.all([
    supabase.from('xp_events').select('kind,amount,day,ref_id').eq('student_id', studentId),
    supabase.from('activity_days').select('day,minutes').eq('student_id', studentId).order('day', { ascending: false }).limit(400),
    supabase.from('mission_progress').select('mission_id').eq('student_id', studentId),
    supabase.from('quiz_attempts').select('mission_id,passed').eq('student_id', studentId),
    supabase.from('recordings').select('mission_id').eq('student_id', studentId),
    supabase.from('mastery_validations').select('lesson_id').eq('student_id', studentId),
    supabase.from('unlocks').select('lesson_id').eq('student_id', studentId),
  ]);

  const xpEvents = (xpRes.data ?? []) as { kind: string; amount: number; day: string; ref_id: string | null }[];
  const xpTotal = xpEvents.reduce((s, e) => s + e.amount, 0);
  const xpToday = xpEvents.filter((e) => e.day === today).reduce((s, e) => s + e.amount, 0);

  const days = (daysRes.data ?? []) as { day: string; minutes: number }[];
  const practicedDays = days.map((d) => d.day);
  const streak = calcStreak(practicedDays, today);
  const minutesToday = days.find((d) => d.day === today)?.minutes ?? 0;

  const missionsDone = new Set<string>(((mpRes.data ?? []) as { mission_id: string }[]).map((r) => r.mission_id));
  const quizPassed = new Set<string>(
    ((quizRes.data ?? []) as { mission_id: string; passed: boolean }[])
      .filter((r) => r.passed)
      .map((r) => r.mission_id),
  );
  const recordingsSubmitted = new Set<string>(
    ((recRes.data ?? []) as { mission_id: string }[]).map((r) => r.mission_id),
  );
  const validations = new Set<string>(((valRes.data ?? []) as { lesson_id: string }[]).map((r) => r.lesson_id));
  const unlocks = new Set<string>(((unRes.data ?? []) as { lesson_id: string }[]).map((r) => r.lesson_id));

  const competencyCounts = new Map<CompetencyId, number>();
  const competencyTotals = new Map<CompetencyId, number>();
  const competencyValidatedLessons = new Map<CompetencyId, number>();
  const competencyLessonTotals = new Map<CompetencyId, number>();
  for (const c of COMPETENCIES) {
    competencyCounts.set(c.id, 0);
    competencyTotals.set(c.id, 0);
    competencyValidatedLessons.set(c.id, 0);
    competencyLessonTotals.set(c.id, 0);
  }
  for (const lesson of ALL_LESSONS) {
    for (const mission of lesson.missions) {
      for (const comp of mission.competencies) {
        competencyTotals.set(comp, (competencyTotals.get(comp) ?? 0) + 1);
        if (missionsDone.has(mission.id)) {
          competencyCounts.set(comp, (competencyCounts.get(comp) ?? 0) + 1);
        }
      }
    }
    // Validação por lição: uma lição com Ouro demonstra TODAS as
    // competências que ela trabalha (o professor validou o domínio na aula).
    const lessonComps = new Set(lesson.missions.flatMap((m) => m.competencies));
    for (const comp of lessonComps) {
      competencyLessonTotals.set(comp, (competencyLessonTotals.get(comp) ?? 0) + 1);
      if (validations.has(lesson.id)) {
        competencyValidatedLessons.set(comp, (competencyValidatedLessons.get(comp) ?? 0) + 1);
      }
    }
  }

  const lessonLevels = new Map<string, LessonLevel>();
  for (const lesson of ALL_LESSONS) {
    lessonLevels.set(
      lesson.id,
      computeLessonLevel(lesson, missionsDone, quizPassed, recordingsSubmitted, validations),
    );
  }

  return {
    profile,
    xpTotal,
    xpToday,
    streak,
    practicedDays,
    minutesToday,
    missionsDone,
    quizPassed,
    recordingsSubmitted,
    validations,
    unlocks,
    competencyCounts,
    lessonLevels,
    competencyTotals,
    competencyValidatedLessons,
    competencyLessonTotals,
  };
}

/**
 * Uma lição está desbloqueada quando:
 * - é a Aula 1 (sempre aberta), ou
 * - a lição anterior chegou a Prata (ou Ouro), ou o professor liberou manualmente, e
 * - os pré-requisitos de competência estão cumpridos.
 * O desbloqueio não é uma prisão: o professor pode liberar qualquer etapa.
 */
export function isLessonUnlocked(lesson: Lesson, state: StudentState): boolean {
  if (lesson.number === 1) return true;
  if (state.unlocks.has(lesson.id)) return true;
  const prev = getLesson(`l${lesson.number - 1}`);
  if (!prev) return false;
  const prevLevel = state.lessonLevels.get(prev.id);
  if (prevLevel !== 'prata' && prevLevel !== 'ouro') return false;
  for (const pre of lesson.prerequisites ?? []) {
    if ((state.competencyCounts.get(pre.competency) ?? 0) < pre.minMissions) return false;
  }
  return true;
}

/** O aluno pode avançar numa competência enquanto reforça outra: lista as competências liberadas. */
export function unlockedCompetencies(state: StudentState): CompetencyId[] {
  return COMPETENCIES.filter((c) => {
    if (!c.requires) return true;
    return c.requires.every((r) => (state.competencyCounts.get(r) ?? 0) >= 1);
  }).map((c) => c.id);
}
