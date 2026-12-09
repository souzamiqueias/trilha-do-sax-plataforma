/**
 * Gamificação — regras do plano (item 3.3), corrigidas pela auditoria:
 * - XP por missão: 20; lição completa: bônus de 40; reforço: 10;
 *   prática livre registrada: 10 XP/dia.
 * - Meta diária: 60 XP (≈ 3 missões, 10–15 min).
 * - Sequência (streak) = dias corridos com prática, calculada a partir dos
 *   registros de dias praticados (activity_days) — nunca travada em 1 dia.
 * - Minutos de prática são por dia: cada dia tem seu próprio registro e
 *   zera no dia seguinte.
 * - Recompensas diárias de XP valem uma vez por dia corrido, não por sessão.
 * - Quiz pode ser refeito livremente depois de passado (nada fica bloqueado).
 *
 * Todas as datas usam o fuso de Brasília (America/Sao_Paulo).
 */

export const XP = {
  mission: 20,
  lessonBonus: 40,
  reinforcement: 10,
  freePracticePerDay: 10,
  dailyGoal: 60,
} as const;

export type XpKind = 'mission' | 'lesson_bonus' | 'reinforcement' | 'free_practice' | 'quiz';

/** Data de hoje no fuso de Brasília, formato YYYY-MM-DD. */
export function todayKey(timeZone = 'America/Sao_Paulo', date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
  return parts; // en-CA produz YYYY-MM-DD
}

export function addDaysKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/**
 * Calcula a sequência (streak) a partir de uma lista de dias praticados
 * (YYYY-MM-DD). Conta os dias corridos terminando hoje (ou ontem, se hoje
 * ainda não houver prática — a sequência não quebra antes do dia acabar).
 */
export function calcStreak(practicedDays: string[], today = todayKey()): number {
  const set = new Set(practicedDays);
  let streak = 0;
  // Começa em hoje; se hoje ainda não tem prática, começa em ontem.
  let cursor = set.has(today) ? today : addDaysKey(today, -1);
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDaysKey(cursor, -1);
  }
  return streak;
}
