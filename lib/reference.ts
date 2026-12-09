import type { SupabaseClient } from '@supabase/supabase-js';
import type { Instrument, ReferenceAudioRow } from './types';

/**
 * Áudios de referência do professor (enviados pelo Teacher Studio).
 * Preferência: áudio do instrumento do aluno; senão, a demonstração do
 * professor; sem nenhum dos dois, o app usa tons sintetizados (marcados).
 *
 * Ordem de busca (a referência da missão vence; a referência geral da aula
 * é o fallback): 1º referência da MISSÃO (instrumento do aluno, depois
 * demonstração do professor); 2º referência GERAL DA AULA (lesson_id, com
 * mission_id nulo — é o que o professor envia quando deixa "Missão" em
 * branco, "— Aula toda —"). Vídeos de embocadura e arquivos de vídeo nunca
 * entram aqui (o player de referência é de áudio).
 */
export async function getReferenceAudioForMission(
  supabase: SupabaseClient,
  missionId: string,
  instrument: Instrument,
  lessonId?: string,
): Promise<{ url: string; label: string; row: ReferenceAudioRow } | null> {
  const pick = (rows: ReferenceAudioRow[]) =>
    rows.find((r) => r.instrument === instrument) ?? rows[0];

  const { data: missionData } = await supabase
    .from('reference_audios')
    .select('*')
    .eq('mission_id', missionId)
    .eq('media_type', 'audio')
    .neq('kind', 'embouchure_demo')
    .in('instrument', [instrument, 'teacher'])
    .order('created_at', { ascending: false });
  let rows = (missionData ?? []) as ReferenceAudioRow[];

  // Fallback: referência geral da aula (mission_id nulo).
  if (rows.length === 0 && lessonId) {
    const { data: lessonData } = await supabase
      .from('reference_audios')
      .select('*')
      .eq('lesson_id', lessonId)
      .is('mission_id', null)
      .eq('media_type', 'audio')
      .neq('kind', 'embouchure_demo')
      .in('instrument', [instrument, 'teacher'])
      .order('created_at', { ascending: false });
    rows = (lessonData ?? []) as ReferenceAudioRow[];
  }

  if (rows.length === 0) return null;
  const row = pick(rows);
  const { data: signed } = await supabase.storage
    .from('reference-audios')
    .createSignedUrl(row.storage_path, 3600);
  if (!signed?.signedUrl) return null;
  return {
    url: signed.signedUrl,
    label:
      row.instrument === 'teacher'
        ? 'Demonstração do professor'
        : `Versão para sax ${row.instrument === 'alto' ? 'alto' : 'tenor'}`,
    row,
  };
}

/** Vídeos demonstrativos de embocadura enviados pelo professor para a lição. */
export async function getEmbouchureVideos(
  supabase: SupabaseClient,
  lessonId: string,
): Promise<{ url: string; label: string }[]> {
  const { data } = await supabase
    .from('reference_audios')
    .select('*')
    .eq('lesson_id', lessonId)
    .eq('kind', 'embouchure_demo')
    .order('created_at', { ascending: false });
  const rows = (data ?? []) as ReferenceAudioRow[];
  const out: { url: string; label: string }[] = [];
  for (const row of rows) {
    const { data: signed } = await supabase.storage
      .from('reference-audios')
      .createSignedUrl(row.storage_path, 3600);
    if (signed?.signedUrl) {
      out.push({ url: signed.signedUrl, label: row.note_label ?? 'Vídeo demonstrativo de embocadura' });
    }
  }
  return out;
}

/** Última gravação do aluno numa missão (para comparação lado a lado). */
export async function getLatestRecordingUrl(
  supabase: SupabaseClient,
  studentId: string,
  missionId: string,
): Promise<string | null> {
  const { data } = await supabase
    .from('recordings')
    .select('storage_path')
    .eq('student_id', studentId)
    .eq('mission_id', missionId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();
  if (!data) return null;
  const { data: signed } = await supabase.storage
    .from('recordings')
    .createSignedUrl((data as { storage_path: string }).storage_path, 3600);
  return signed?.signedUrl ?? null;
}
