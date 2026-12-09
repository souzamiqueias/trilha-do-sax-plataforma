import { createClient } from '@/lib/supabase/server';
import { getEmbouchureVideos } from '@/lib/reference';

/**
 * Espaço reservado para vídeos demonstrativos de embocadura enviados pelo
 * professor (Teacher Studio → Áudios de referência). Sem vídeo, mostra o
 * espaço reservado — nunca um vídeo inventado.
 */
export default async function TeacherMediaSlot({ lessonId }: { lessonId: string }) {
  const supabase = await createClient();
  let videos: { url: string; label: string }[] = [];
  try {
    videos = await getEmbouchureVideos(supabase, lessonId);
  } catch {
    videos = [];
  }

  if (videos.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50 p-4 text-center">
        <p className="font-extrabold text-stone-600">🎥 Vídeo demonstrativo de embocadura</p>
        <p className="mt-1 text-sm text-stone-500">
          Espaço reservado: o professor ainda não enviou o vídeo demonstrativo. Quando ele enviar,
          o vídeo aparece aqui.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4">
      <p className="mb-2 font-extrabold text-stone-800">🎥 Vídeo demonstrativo de embocadura (professor)</p>
      {videos.map((v) => (
        <figure key={v.url} className="mb-3">
          <video src={v.url} controls className="w-full rounded-xl" />
          <figcaption className="mt-1 text-sm text-stone-600">{v.label}</figcaption>
        </figure>
      ))}
    </div>
  );
}
