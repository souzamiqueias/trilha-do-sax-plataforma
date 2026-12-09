import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getStudentState, isLessonUnlocked } from '@/lib/progress';
import { ALL_LESSONS, getMission } from '@/lib/content';
import TeacherStudentPanel, { type PanelLesson, type PanelRecording } from '@/components/TeacherStudentPanel';
import { Card, SectionTitle } from '@/components/ui';

export default async function ProfessorAlunoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', id).single();
  if (!profile) notFound();
  const student = profile as { id: string; name: string; email: string; instrument: string | null };
  const state = await getStudentState(supabase, id);

  const lessons: PanelLesson[] = ALL_LESSONS.map((l) => ({
    id: l.id,
    number: l.number,
    title: l.title,
    level: state?.lessonLevels.get(l.id) ?? null,
    unlocked: state ? isLessonUnlocked(l, state) : false,
  }));

  const { data: recRows } = await supabase
    .from('recordings')
    .select('*')
    .eq('student_id', id)
    .order('created_at', { ascending: false })
    .limit(20);
  const recordings: PanelRecording[] = [];
  for (const r of (recRows ?? []) as {
    id: string;
    mission_id: string;
    status: string;
    storage_path: string;
    self_assessment: { criteria: Record<string, number>; note: string } | null;
    teacher_feedback: string | null;
    created_at: string;
  }[]) {
    const { data: signed } = await supabase.storage.from('recordings').createSignedUrl(r.storage_path, 3600);
    recordings.push({
      id: r.id,
      missionTitle: getMission(r.mission_id)?.mission.title ?? r.mission_id,
      status: r.status,
      audioUrl: signed?.signedUrl ?? '',
      selfAssessment: r.self_assessment,
      teacherFeedback: r.teacher_feedback,
      createdAt: r.created_at,
    });
  }

  const { data: noteRows } = await supabase
    .from('teacher_notes')
    .select('*')
    .eq('student_id', id)
    .order('created_at', { ascending: false })
    .limit(20);
  const notes = ((noteRows ?? []) as { id: string; kind: string; content: string; created_at: string }[]).map(
    (n) => ({ id: n.id, kind: n.kind, content: n.content, createdAt: n.created_at }),
  );

  const { data: recRecs } = await supabase
    .from('recommendations')
    .select('*')
    .eq('student_id', id)
    .eq('status', 'active')
    .order('created_at', { ascending: false });
  const recommendations = ((recRecs ?? []) as { id: string; title: string; body: string }[]).map((r) => ({
    id: r.id,
    title: r.title,
    body: r.body,
  }));

  const { data: diffRows } = await supabase
    .from('difficulty_flags')
    .select('*')
    .eq('student_id', id)
    .order('count', { ascending: false });
  const difficulties = ((diffRows ?? []) as { difficulty_key: string; count: number }[]).map((d) => ({
    key: d.difficulty_key,
    count: d.count,
  }));

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Link href="/professor" className="text-sm font-bold text-stone-400 underline">
          ← Voltar para os alunos
        </Link>
        <h1 className="mt-1 text-2xl font-extrabold">{student.name || student.email}</h1>
        <p className="text-stone-600">
          {student.email}
          {student.instrument ? ` · sax ${student.instrument}` : ''}
          {state ? ` · ⭐ ${state.xpTotal} XP · 🔥 ${state.streak} dias seguidos · ${state.minutesToday} min hoje` : ''}
        </p>
      </div>

      {state && (
        <Card>
          <SectionTitle>Progresso por lição</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {lessons.map((l) => (
              <span
                key={l.id}
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  l.level === 'ouro'
                    ? 'bg-yellow-100 text-yellow-800'
                    : l.level === 'prata'
                      ? 'bg-slate-200 text-slate-800'
                      : l.level === 'bronze'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-stone-100 text-stone-500'
                }`}
              >
                Aula {l.number}: {l.level ?? 'não iniciada'}
              </span>
            ))}
          </div>
        </Card>
      )}

      <TeacherStudentPanel
        studentId={id}
        studentName={student.name || student.email}
        lessons={lessons}
        recordings={recordings}
        notes={notes}
        recommendations={recommendations}
        difficulties={difficulties}
      />
    </div>
  );
}
