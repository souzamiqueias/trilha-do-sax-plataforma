import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getStudentState, isLessonUnlocked } from '@/lib/progress';
import { getMission, publicQuizQuestions } from '@/lib/content';
import type { Mission, QuizQuestionPublic } from '@/lib/types';
import MissionRunner from '@/components/MissionRunner';
import TeacherMediaSlot from '@/components/TeacherMediaSlot';
import { getLatestRecordingUrl, getReferenceAudioForMission } from '@/lib/reference';

export default async function MissaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = getMission(id);
  if (!found) notFound();
  const { mission, lesson } = found;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const state = await getStudentState(supabase, user.id);
  if (!state) redirect('/login');
  if (!isLessonUnlocked(lesson, state)) redirect(`/aluno/licao/${lesson.id}`);

  const instrument = state.profile.instrument ?? 'alto';
  const { data: consent } = await supabase
    .from('consents')
    .select('recording_consent')
    .eq('student_id', user.id)
    .single();
  const hasConsent = (consent as { recording_consent: boolean } | null)?.recording_consent ?? false;

  // O quiz vai ao navegador SEM gabarito e SEM explicação: a correção é
  // feita no servidor depois do envio (ver publicQuizQuestions).
  const missionForClient: Omit<Mission, 'quiz'> & { quiz?: QuizQuestionPublic[] } = {
    ...mission,
    quiz: publicQuizQuestions(mission.quiz),
  };

  let referenceAudio: { url: string; label: string } | null = null;
  let latestRecordingUrl: string | null = null;
  try {
    referenceAudio = await getReferenceAudioForMission(supabase, mission.id, instrument, lesson.id);
    latestRecordingUrl = await getLatestRecordingUrl(supabase, user.id, mission.id);
  } catch {
    // Sem Supabase configurado, segue com tons sintetizados.
  }

  return (
    <div className="flex flex-col gap-4">
      <Link href={`/aluno/licao/${lesson.id}`} className="text-sm font-bold text-plum-light underline">
        ← Voltar para a lição — Aula {lesson.number}: {lesson.title}
      </Link>
      <MissionRunner
        mission={missionForClient}
        lesson={lesson}
        instrument={instrument}
        studentId={user.id}
        hasConsent={hasConsent}
        referenceAudio={referenceAudio}
        latestRecordingUrl={latestRecordingUrl}
        alreadyDone={state.missionsDone.has(mission.id)}
        mediaSlot={lesson.id === 'l1' ? <TeacherMediaSlot lessonId={lesson.id} /> : undefined}
      />
    </div>
  );
}
