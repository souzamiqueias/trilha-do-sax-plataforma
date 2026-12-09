import { createClient } from '@/lib/supabase/server';
import { getLesson, getMission } from '@/lib/content';
import ReferenceUploadForm from '@/components/ReferenceUploadForm';
import DeleteReferenceButton from '@/components/DeleteReferenceButton';
import { Card, SectionTitle } from '@/components/ui';

export default async function AudiosPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from('reference_audios')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);
  const rows = (data ?? []) as {
    id: string;
    lesson_id: string | null;
    mission_id: string | null;
    note_label: string | null;
    instrument: string;
    media_type: string;
    kind: string;
    storage_path: string;
    created_at: string;
  }[];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold">🎙️ Áudios e vídeos de referência</h1>
        <p className="text-stone-600">
          Envie suas gravações reais (por nota ou exercício, para alto, tenor e demonstração) e os vídeos
          de embocadura. Enquanto não houver gravação real, o aluno ouve o tom sintetizado — marcado
          claramente como &ldquo;referência sintetizada&rdquo;.
        </p>
      </div>

      <ReferenceUploadForm />

      <div>
        <SectionTitle>Referências enviadas</SectionTitle>
        {rows.length === 0 && <p className="text-sm text-stone-600">Nenhuma referência enviada ainda.</p>}
        <div className="flex flex-col gap-2">
          {rows.map((r) => (
            <Card key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-extrabold">
                  {r.note_label ?? `${r.kind === 'embouchure_demo' ? 'Demonstração de embocadura' : r.kind === 'note' ? 'Nota' : 'Exercício'}`}
                </p>
                <p className="text-sm text-stone-600">
                  {r.lesson_id ? `Aula ${getLesson(r.lesson_id)?.number ?? '?'} — ` : ''}
                  {r.mission_id ? `${getMission(r.mission_id)?.mission.title ?? r.mission_id} · ` : ''}
                  {r.media_type === 'video' ? '🎥 Vídeo' : '🔊 Áudio'} ·{' '}
                  {r.instrument === 'teacher' ? 'demonstração do professor' : `sax ${r.instrument}`} ·{' '}
                  {new Date(r.created_at).toLocaleString('pt-BR')}
                </p>
              </div>
              <DeleteReferenceButton id={r.id} storagePath={r.storage_path} />
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
