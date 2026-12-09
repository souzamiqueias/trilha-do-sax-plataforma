'use server';

import { revalidatePath } from 'next/cache';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createAdminClient, createClient } from './supabase/server';
import { getLesson, getMission } from './content';
import { DIFFICULTY_RULES, genericRule } from './adaptive';
import { todayKey, XP, type XpKind } from './gamification';
import { getStudentState, isLessonUnlocked } from './progress';
import type { Instrument, Lesson, Mission } from './types';

/**
 * Integridade das ações (revisão técnica):
 * - Nada que decide XP, progresso ou aprovação confia no cliente.
 * - Progresso (missão, quiz, gravação): o aluno NÃO tem permissão de INSERT
 *   no banco — os registros só são criados AQUI, com service_role, depois
 *   das validações. Sem a chave service_role configurada, essas ações falham
 *   de forma controlada (ok: false), em vez de registrar sem validar.
 * - Quiz: a pontuação é calculada AQUI, a partir das respostas e do
 *   gabarito em lib/content.ts. O cliente nunca envia "score".
 * - Gravação: o caminho no Storage é validado (pasta do aluno e da missão)
 *   e o arquivo é conferido (tipo áudio, tamanho) antes de registrar. O
 *   consentimento é conferido no servidor (não só na tela) e registrado
 *   somente aqui, com service_role — o aluno não tem INSERT/UPDATE na
 *   tabela `consents` e não consegue alterar o próprio registro. Os
 *   metadados de tamanho e MIME são obrigatórios e o arquivo rejeitado é
 *   removido do Storage para não ficar órfão.
 * - Missão: só conclui se a missão existe, é do tipo certo e a lição está
 *   desbloqueada para o aluno.
 * - XP, minutos, dificuldades e recomendações: só via funções SECURITY
 *   DEFINER (service_role) — ver supabase/migrations/001_init.sql.
 *   Sem a chave service_role configurada, essas operações falham de forma
 *   controlada (a missão é registrada, mas sem XP).
 */

const MAX_RECORDING_BYTES = 10 * 1024 * 1024; // 10 MB
const AUDIO_EXTENSIONS = ['webm', 'mp3', 'wav', 'ogg', 'm4a', 'mp4', 'aac', 'flac'];

async function currentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

/** Cliente service_role (só no servidor). Null quando a chave não está configurada. */
function adminClient(): SupabaseClient | null {
  return createAdminClient();
}

/**
 * Concede XP de forma atômica e idempotente via função award_xp.
 * A referência identifica a recompensa: id da missão/lição (1x para sempre)
 * ou "day:AAAA-MM-DD" (1x por dia corrido, ex.: prática livre).
 */
async function awardXp(
  studentId: string,
  kind: XpKind,
  amount: number,
  refId: string | null,
): Promise<boolean> {
  const admin = adminClient();
  if (!admin) return false;
  const day = todayKey();
  const ref = refId ?? `day:${day}`;
  const { data, error } = await admin.rpc('award_xp', {
    p_student_id: studentId,
    p_kind: kind,
    p_amount: amount,
    p_ref_id: ref,
    p_day: day,
  });
  if (error) return false;
  return data === true;
}

/** Soma minutos ao dia do aluno de forma atômica via função add_activity_minutes. */
async function logActivity(studentId: string, minutes: number): Promise<void> {
  const admin = adminClient();
  if (!admin) return;
  const day = todayKey();
  const m = Math.max(1, Math.min(180, Math.round(minutes)));
  await admin.rpc('add_activity_minutes', {
    p_student_id: studentId,
    p_day: day,
    p_minutes: m,
  });
}

/**
 * Registra uma dificuldade (contador atômico) e, a partir da 2ª ocorrência,
 * cria a recomendação com 3 exercícios progressivos (1x por dificuldade).
 */
async function recordDifficulty(studentId: string, key: string, label: string): Promise<void> {
  const admin = adminClient();
  if (!admin) return;
  const { data: count } = await admin.rpc('increment_difficulty', {
    p_student_id: studentId,
    p_key: key,
  });
  const rule = DIFFICULTY_RULES[key] ?? genericRule(key, label);
  if (typeof count !== 'number' || count < rule.threshold) return;
  const body = rule.exercises
    .map((e, i) => `${i + 1}. ${e.title} — ${e.description}${e.bpm ? ` (${e.bpm} bpm)` : ''}`)
    .join('\n');
  await admin.rpc('add_recommendation_once', {
    p_student_id: studentId,
    p_key: key,
    p_title: `Reforço: ${rule.label}`,
    p_body: body,
  });
}

/** A lição da missão está desbloqueada para este aluno? */
async function canDoMission(
  supabase: SupabaseClient,
  userId: string,
  lesson: Lesson,
): Promise<boolean> {
  const state = await getStudentState(supabase, userId);
  if (!state) return false;
  return isLessonUnlocked(lesson, state);
}

/**
 * Conclusão de missão (uso interno): registra o progresso de forma atômica
 * (upsert com ON CONFLICT — duas requisições simultâneas só registram uma
 * vez), dá o XP da missão e o bônus de lição completa quando for o caso.
 * Devolve completed=false quando a missão já estava concluída.
 * O registro é feito com service_role: o aluno não tem INSERT em
 * mission_progress. Sem a chave, a conclusão falha (completed=false).
 */
async function awardMissionCompletion(
  supabase: SupabaseClient,
  userId: string,
  mission: Mission,
  lesson: Lesson,
  minutes: number,
): Promise<{ completed: boolean; xp: number }> {
  const admin = adminClient();
  if (!admin) return { completed: false, xp: 0 };
  const { data: inserted } = await admin
    .from('mission_progress')
    .upsert(
      { student_id: userId, mission_id: mission.id, xp_awarded: mission.xp },
      { onConflict: 'student_id,mission_id', ignoreDuplicates: true },
    )
    .select('id');
  if (!inserted || inserted.length === 0) return { completed: false, xp: 0 };

  const kind: XpKind = mission.reinforcement ? 'reinforcement' : 'mission';
  await awardXp(userId, kind, mission.xp, mission.id);
  await logActivity(userId, minutes);

  // Bônus de lição completa (40 XP, 1x por lição — a função award_xp é idempotente).
  const { data: progress } = await supabase
    .from('mission_progress')
    .select('mission_id')
    .eq('student_id', userId);
  const doneIds = new Set(((progress ?? []) as { mission_id: string }[]).map((r) => r.mission_id));
  if (lesson.missions.every((m) => doneIds.has(m.id))) {
    await awardXp(userId, 'lesson_bonus', XP.lessonBonus, lesson.id);
  }
  return { completed: true, xp: mission.xp };
}

/** Concluir uma missão (ouvir, praticar, palmas, sustentação, dedilhado). */
export async function completeMission(missionId: string, minutes = 5): Promise<{ ok: boolean; xp: number }> {
  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, xp: 0 };
  const found = getMission(missionId);
  if (!found) return { ok: false, xp: 0 };
  const { mission, lesson } = found;
  // Quiz e gravação só concluem pelo próprio fluxo (submitQuiz/submitRecording),
  // que valida as respostas e o arquivo — nunca por chamada direta.
  if (mission.kind === 'quiz' || mission.kind === 'record') return { ok: false, xp: 0 };
  if (!(await canDoMission(supabase, user.id, lesson))) return { ok: false, xp: 0 };
  const mins = Math.max(1, Math.min(60, Math.round(minutes)));
  const res = await awardMissionCompletion(supabase, user.id, mission, lesson, mins);
  revalidatePath('/aluno');
  revalidatePath(`/aluno/licao/${lesson.id}`);
  // ok = registrado de verdade. Sem service_role (ou missão já feita),
  // completed=false e a tela não marca a missão como concluída.
  return { ok: res.completed, xp: res.xp };
}

/**
 * Registrar uma tentativa de quiz (refazer é livre).
 * A pontuação é calculada NO SERVIDOR, comparando as respostas com o
 * gabarito em lib/content.ts — o cliente envia só as respostas e nunca
 * recebe o gabarito. A correção por pergunta (certo/errado + explicação)
 * volta SÓ depois do envio, junto com o resultado.
 */
export async function submitQuiz(
  missionId: string,
  answers: Record<string, number>,
): Promise<{
  ok: boolean;
  passed: boolean;
  score: number;
  total: number;
  feedback: { questionId: string; correct: boolean; explanation: string }[];
}> {
  const fail = { ok: false, passed: false, score: 0, total: 0, feedback: [] as { questionId: string; correct: boolean; explanation: string }[] };
  const { supabase, user } = await currentUser();
  if (!user) return fail;
  const found = getMission(missionId);
  if (!found) return fail;
  const { mission, lesson } = found;
  if (mission.kind !== 'quiz' || !mission.quiz) return fail;
  if (!(await canDoMission(supabase, user.id, lesson))) return fail;
  if (!answers || typeof answers !== 'object') return fail;

  let score = 0;
  const wrongTopics: { topic: string; label: string }[] = [];
  const feedback: { questionId: string; correct: boolean; explanation: string }[] = [];
  for (const q of mission.quiz) {
    const a = answers[q.id];
    const valid = Number.isInteger(a) && a >= 0 && a < q.options.length;
    const correct = valid && a === q.answer;
    feedback.push({ questionId: q.id, correct, explanation: q.explanation });
    if (correct) {
      score += 1;
    } else {
      wrongTopics.push({ topic: q.topic, label: q.question });
    }
  }
  const total = mission.quiz.length;
  const passed = total > 0 && score / total >= 0.7;

  // Registro com service_role: o aluno não tem INSERT em quiz_attempts.
  const admin = adminClient();
  if (!admin) return fail;
  const { error: insertError } = await admin.from('quiz_attempts').insert({
    student_id: user.id,
    mission_id: missionId,
    score,
    total,
    passed,
  });
  if (insertError) return fail;
  for (const w of wrongTopics) {
    await recordDifficulty(user.id, w.topic, w.label);
  }
  if (passed) {
    await awardMissionCompletion(supabase, user.id, mission, lesson, 5);
  }
  revalidatePath(`/aluno/missao/${missionId}`);
  return { ok: true, passed, score, total, feedback };
}

/** Remove um arquivo órfão do Storage (upload feito, envio recusado). Melhor esforço. */
async function removeOrphanRecording(storagePath: string): Promise<void> {
  const admin = adminClient();
  if (!admin) return;
  try {
    await admin.storage.from('recordings').remove([storagePath]);
  } catch {
    /* o arquivo fica órfão na pasta do aluno; o limite do bucket o contém */
  }
}

/**
 * Enviar uma gravação (após o upload para o Storage) + autoavaliação.
 * Valida no servidor: consentimento registrado, missão de gravação, lição
 * desbloqueada, caminho do arquivo dentro da pasta do aluno e da missão,
 * arquivo existe no Storage, é áudio e está dentro do limite; critérios
 * conferidos com os da missão. Os metadados de tamanho e MIME são
 * obrigatórios — sem eles, a validação falha (fail closed). Se o envio for
 * recusado depois do upload, o arquivo é removido do Storage.
 * O registro é feito com service_role: o aluno não tem INSERT em recordings.
 */
export async function submitRecording(
  missionId: string,
  storagePath: string,
  selfAssessment: { criteria: Record<string, number>; note: string },
): Promise<{ ok: boolean }> {
  const { supabase, user } = await currentUser();
  if (!user) return { ok: false };
  const found = getMission(missionId);
  if (!found) return { ok: false };
  const { mission, lesson } = found;
  if (mission.kind !== 'record') return { ok: false };
  if (!(await canDoMission(supabase, user.id, lesson))) return { ok: false };

  // Consentimento conferido no servidor (não só na tela): sem registro de
  // consentimento, não há gravação. Falha fechada quando não dá para confirmar.
  const { data: consentRow } = await supabase
    .from('consents')
    .select('recording_consent')
    .eq('student_id', user.id)
    .single();
  if (!(consentRow as { recording_consent: boolean } | null)?.recording_consent) {
    return { ok: false };
  }

  // O arquivo precisa estar na pasta do aluno e da missão: <aluno>/<missão>/<arquivo>.
  const expectedPrefix = `${user.id}/${missionId}/`;
  if (typeof storagePath !== 'string' || !storagePath.startsWith(expectedPrefix)) return { ok: false };
  const fileName = storagePath.slice(expectedPrefix.length);
  if (!fileName || fileName.includes('/')) return { ok: false };
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (!AUDIO_EXTENSIONS.includes(ext)) return { ok: false };

  // Conferir o arquivo no Storage: existe, é áudio e está dentro do limite.
  // Metadados ausentes = falha (não se assume que o arquivo é válido).
  const { data: files } = await supabase.storage
    .from('recordings')
    .list(`${user.id}/${missionId}`, { search: fileName });
  const file = (files ?? []).find((f) => f.name === fileName) as
    | { metadata?: { size?: number; mimetype?: string } }
    | undefined;
  if (!file) return { ok: false };
  const size = file.metadata?.size;
  const mime = file.metadata?.mimetype;
  if (size === undefined || mime === undefined) {
    await removeOrphanRecording(storagePath);
    return { ok: false };
  }
  if (size > MAX_RECORDING_BYTES || !mime.startsWith('audio/')) {
    await removeOrphanRecording(storagePath);
    return { ok: false };
  }

  // Autoavaliação: todos os critérios da missão, de 1 a 5 estrelas, sem extras.
  const criteria = mission.recordCriteria ?? [];
  const entries = Object.entries(selfAssessment?.criteria ?? {});
  if (entries.length !== criteria.length) {
    await removeOrphanRecording(storagePath);
    return { ok: false };
  }
  const allowed = new Set(criteria.map((c) => c.id));
  for (const [id, stars] of entries) {
    if (!allowed.has(id)) {
      await removeOrphanRecording(storagePath);
      return { ok: false };
    }
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      await removeOrphanRecording(storagePath);
      return { ok: false };
    }
  }
  if (typeof selfAssessment?.note !== 'string' || selfAssessment.note.length > 2000) {
    await removeOrphanRecording(storagePath);
    return { ok: false };
  }

  // Registro com service_role: o aluno não tem INSERT em recordings.
  const admin = adminClient();
  if (!admin) {
    await removeOrphanRecording(storagePath);
    return { ok: false };
  }
  const { error } = await admin.from('recordings').insert({
    student_id: user.id,
    mission_id: missionId,
    storage_path: storagePath,
    status: 'pending',
    self_assessment: selfAssessment,
  });
  if (error) {
    await removeOrphanRecording(storagePath);
    return { ok: false };
  }
  // Autoavaliação com 1–2 estrelas = "travei" → alimenta o sistema adaptativo.
  for (const c of criteria) {
    const stars = selfAssessment.criteria[c.id];
    if (stars !== undefined && stars <= 2 && c.difficultyKey) {
      await recordDifficulty(user.id, c.difficultyKey, c.label);
    }
  }
  await awardMissionCompletion(supabase, user.id, mission, lesson, 5);
  revalidatePath(`/aluno/missao/${missionId}`);
  return { ok: true };
}

/** Prática livre: registra minutos do dia e dá 10 XP 1x por dia corrido. */
export async function logFreePractice(minutes: number): Promise<{ ok: boolean; xp: number }> {
  const { user } = await currentUser();
  if (!user) return { ok: false, xp: 0 };
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 180) return { ok: false, xp: 0 };
  await logActivity(user.id, minutes);
  const awarded = await awardXp(user.id, 'free_practice', XP.freePracticePerDay, null);
  revalidatePath('/aluno');
  revalidatePath('/aluno/pratica');
  return { ok: true, xp: awarded ? XP.freePracticePerDay : 0 };
}

export async function setInstrument(instrument: Instrument): Promise<{ ok: boolean }> {
  const { supabase, user } = await currentUser();
  if (!user) return { ok: false };
  if (instrument !== 'alto' && instrument !== 'tenor') return { ok: false };
  const { error } = await supabase.from('profiles').update({ instrument }).eq('id', user.id);
  if (!error) revalidatePath('/aluno');
  return { ok: !error };
}

export async function saveConsent(): Promise<{ ok: boolean }> {
  const { user } = await currentUser();
  if (!user) return { ok: false };
  // O consentimento é registrado SOMENTE aqui, com service_role: o aluno
  // não tem permissão de INSERT/UPDATE na tabela `consents`, então não
  // consegue alterar o próprio registro depois de dado (nem apagar o
  // consentimento, nem mudar a data). Sem a chave service_role, falha
  // de forma controlada.
  const admin = adminClient();
  if (!admin) return { ok: false };
  const { error } = await admin.from('consents').upsert({
    student_id: user.id,
    recording_consent: true,
    consented_at: new Date().toISOString(),
  });
  return { ok: !error };
}

export async function dismissRecommendation(id: string): Promise<{ ok: boolean }> {
  const { user } = await currentUser();
  if (!user) return { ok: false };
  const admin = adminClient();
  if (!admin) return { ok: false };
  const { error } = await admin
    .from('recommendations')
    .update({ status: 'dismissed' })
    .eq('id', id)
    .eq('student_id', user.id);
  if (!error) revalidatePath('/aluno');
  return { ok: !error };
}

/* ---------------- Professor ---------------- */

async function requireTeacher() {
  const { supabase, user } = await currentUser();
  if (!user) return { supabase, user: null, isTeacher: false };
  const { data } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  return { supabase, user, isTeacher: (data as { role: string } | null)?.role === 'teacher' };
}

/**
 * Professor autenticado + cliente service_role. As escritas do professor
 * (aprovar, Ouro, desbloqueio, notas) passam pelo service_role, porque o
 * RLS não dá nenhuma permissão de escrita nessas tabelas ao navegador.
 */
async function teacherAdmin(): Promise<{ admin: SupabaseClient; user: NonNullable<Awaited<ReturnType<typeof currentUser>>['user']> } | null> {
  const { user, isTeacher } = await requireTeacher();
  if (!isTeacher || !user) return null;
  const admin = adminClient();
  if (!admin) return null;
  return { admin, user };
}

export async function approveRecording(id: string): Promise<{ ok: boolean }> {
  const t = await teacherAdmin();
  if (!t) return { ok: false };
  const { data: rec } = await t.admin.from('recordings').select('id').eq('id', id).single();
  if (!rec) return { ok: false };
  const { error } = await t.admin.from('recordings').update({ status: 'approved' }).eq('id', id);
  if (!error) revalidatePath('/professor');
  return { ok: !error };
}

export async function requestRevision(id: string, feedback: string): Promise<{ ok: boolean }> {
  const t = await teacherAdmin();
  if (!t) return { ok: false };
  if (typeof feedback !== 'string' || feedback.trim().length === 0 || feedback.length > 2000) {
    return { ok: false };
  }
  const { data: rec } = await t.admin.from('recordings').select('id').eq('id', id).single();
  if (!rec) return { ok: false };
  const { error } = await t.admin
    .from('recordings')
    .update({ status: 'revision', teacher_feedback: feedback.trim() })
    .eq('id', id);
  if (!error) revalidatePath('/professor');
  return { ok: !error };
}

/** Validar domínio (Ouro) de uma lição para um aluno. */
export async function validateMastery(studentId: string, lessonId: string): Promise<{ ok: boolean }> {
  const t = await teacherAdmin();
  if (!t) return { ok: false };
  if (!getLesson(lessonId)) return { ok: false };
  const { error } = await t.admin.from('mastery_validations').upsert({
    student_id: studentId,
    lesson_id: lessonId,
    validated_by: t.user.id,
  });
  if (!error) revalidatePath('/professor');
  return { ok: !error };
}

/** Liberar manualmente uma lição para um aluno (o desbloqueio não é uma prisão). */
export async function manualUnlock(studentId: string, lessonId: string): Promise<{ ok: boolean }> {
  const t = await teacherAdmin();
  if (!t) return { ok: false };
  if (!getLesson(lessonId)) return { ok: false };
  const { error } = await t.admin.from('unlocks').upsert({
    student_id: studentId,
    lesson_id: lessonId,
    unlocked_by: t.user.id,
  });
  if (!error) revalidatePath('/professor');
  return { ok: !error };
}

export async function addObservation(studentId: string, text: string): Promise<{ ok: boolean }> {
  const t = await teacherAdmin();
  if (!t) return { ok: false };
  if (typeof text !== 'string' || text.trim().length === 0 || text.length > 10000) return { ok: false };
  const { error } = await t.admin.from('teacher_notes').insert({
    student_id: studentId,
    author_id: t.user.id,
    kind: 'observation',
    content: text.trim(),
  });
  if (!error) revalidatePath('/professor');
  return { ok: !error };
}

export async function saveLessonSummary(studentId: string, content: string): Promise<{ ok: boolean }> {
  const t = await teacherAdmin();
  if (!t) return { ok: false };
  if (typeof content !== 'string' || content.trim().length === 0 || content.length > 10000) {
    return { ok: false };
  }
  const { error } = await t.admin.from('teacher_notes').insert({
    student_id: studentId,
    author_id: t.user.id,
    kind: 'lesson_summary',
    content: content.trim(),
  });
  if (!error) revalidatePath('/professor');
  return { ok: !error };
}

/**
 * Gera o rascunho pós-aula (editável): resumo do encontro, habilidades
 * trabalhadas, dificuldades, conteúdo para revisar, sugestão de próxima
 * aula e tarefa de casa — a partir da atividade real do aluno.
 */
export async function generateLessonSummaryDraft(studentId: string): Promise<{ ok: boolean; draft: string }> {
  const { supabase, isTeacher } = await requireTeacher();
  if (!isTeacher) return { ok: false, draft: '' };
  const { data: profile } = await supabase.from('profiles').select('name').eq('id', studentId).single();
  const name = (profile as { name: string } | null)?.name ?? 'Aluno(a)';
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [mp, quiz, recs, diffs] = await Promise.all([
    supabase.from('mission_progress').select('mission_id,completed_at').eq('student_id', studentId).gte('completed_at', sevenDaysAgo).order('completed_at', { ascending: false }),
    supabase.from('quiz_attempts').select('mission_id,score,total,passed,created_at').eq('student_id', studentId).gte('created_at', sevenDaysAgo).order('created_at', { ascending: false }).limit(10),
    supabase.from('recordings').select('mission_id,status,created_at').eq('student_id', studentId).gte('created_at', sevenDaysAgo).order('created_at', { ascending: false }),
    supabase.from('difficulty_flags').select('difficulty_key,count').eq('student_id', studentId).order('count', { ascending: false }).limit(5),
  ]);

  const missionsDone = ((mp.data ?? []) as { mission_id: string }[]).map((r) => r.mission_id);
  const missionNames = missionsDone
    .map((id) => getMission(id)?.mission.title ?? id)
    .filter((v, i, a) => a.indexOf(v) === i);
  const lessonsTouched = [...new Set(missionsDone.map((id) => getMission(id)?.lesson.title ?? ''))].filter(Boolean);
  const quizRows = (quiz.data ?? []) as { mission_id: string; score: number; total: number; passed: boolean }[];
  const quizSummary =
    quizRows.length > 0
      ? quizRows.map((q) => `${getMission(q.mission_id)?.mission.title ?? q.mission_id}: ${q.score}/${q.total} (${q.passed ? 'passou' : 'não passou'})`).join('; ')
      : 'Nenhum quiz respondido nos últimos 7 dias.';
  const recRows = (recs.data ?? []) as { mission_id: string; status: string }[];
  const recSummary =
    recRows.length > 0
      ? recRows.map((r) => `${getMission(r.mission_id)?.mission.title ?? r.mission_id} (${r.status === 'approved' ? 'aprovada' : r.status === 'revision' ? 'revisão pedida' : 'aguardando'})`).join('; ')
      : 'Nenhuma gravação enviada nos últimos 7 dias.';
  const diffRows = (diffs.data ?? []) as { difficulty_key: string; count: number }[];
  const diffSummary =
    diffRows.length > 0
      ? diffRows.map((d) => `${d.difficulty_key} (${d.count}x)`).join(', ')
      : 'Nenhuma dificuldade repetida registrada.';
  const nextLesson = (() => {
    for (const lesson of [getLesson('l1'), getLesson('l2'), getLesson('l3'), getLesson('l4'), getLesson('l5'), getLesson('l6')]) {
      if (!lesson) continue;
      const done = lesson.missions.every((m) => missionsDone.includes(m.id));
      if (!done) return lesson;
    }
    return null;
  })();

  const draft = [
    `Resumo da aula — ${name}`,
    '',
    `Encontro: ${lessonsTouched.length > 0 ? lessonsTouched.join(', ') : 'sem registro de lição nesta semana'}.`,
    '',
    `Habilidades trabalhadas: ${missionNames.length > 0 ? missionNames.join('; ') : 'nenhuma missão registrada nos últimos 7 dias'}.`,
    '',
    `Dificuldades observadas: ${diffSummary}.`,
    '',
    `Quizzes: ${quizSummary}.`,
    '',
    `Gravações: ${recSummary}.`,
    '',
    `Conteúdo para revisar: ${diffRows.length > 0 ? diffRows.map((d) => d.difficulty_key).join(', ') : 'revisão espaçada das últimas lições'}.`,
    '',
    `Sugestão de próxima aula: ${nextLesson ? `${nextLesson.title} (Aula ${nextLesson.number})` : 'concluir o Mundo 1 e avaliar o avanço para o Módulo 2'}.`,
    '',
    'Tarefa de casa: 5 min/dia — som longo na boquilha + exercícios da lição atual + mini-melodia.',
    '',
    '(Rascunho gerado automaticamente a partir da atividade do aluno — edite antes de salvar.)',
  ].join('\n');

  return { ok: true, draft };
}

/**
 * Promoção automática do professor no login (exige TEACHER_EMAIL + service_role
 * configurados + e-mail confirmado). A promoção manual pelo SQL (ver README,
 * passo 4) continua sendo o caminho preferido nos primeiros testes; a
 * automática só existe para não travar o deploy quando o professor já
 * confirmou o e-mail.
 */
export async function maybePromoteTeacher(): Promise<void> {
  const { user } = await currentUser();
  if (!user) return;
  if (!user.email_confirmed_at) return;
  const teacherEmail = process.env.TEACHER_EMAIL;
  if (!teacherEmail || user.email !== teacherEmail) return;
  const admin = createAdminClient();
  if (!admin) return;
  await admin.from('profiles').update({ role: 'teacher' }).eq('id', user.id);
}
