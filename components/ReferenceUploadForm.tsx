'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { ALL_LESSONS } from '@/lib/content';
import type { Instrument } from '@/lib/types';

export default function ReferenceUploadForm() {
  const [lessonId, setLessonId] = useState('l1');
  const [missionId, setMissionId] = useState('');
  const [noteLabel, setNoteLabel] = useState('');
  const [instrument, setInstrument] = useState<Instrument | 'teacher'>('alto');
  const [mediaType, setMediaType] = useState<'audio' | 'video'>('audio');
  const [kind, setKind] = useState<'note' | 'exercise' | 'embouchure_demo'>('exercise');
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState('');
  const [uploading, setUploading] = useState(false);

  const lesson = ALL_LESSONS.find((l) => l.id === lessonId);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setMsg('Escolha um arquivo de áudio ou vídeo.');
      return;
    }
    setUploading(true);
    setMsg('');
    try {
      const supabase = createClient();
      const path = `teacher/${kind}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const { error: upErr } = await supabase.storage.from('reference-audios').upload(path, file, {
        contentType: file.type,
        upsert: false,
      });
      if (upErr) throw new Error(upErr.message);
      const { error: insErr } = await supabase.from('reference_audios').insert({
        lesson_id: lessonId,
        mission_id: missionId || null,
        note_label: noteLabel || null,
        instrument,
        media_type: mediaType,
        kind,
        storage_path: path,
      });
      if (insErr) throw new Error(insErr.message);
      setMsg('✅ Enviado! Os alunos passam a ouvir este áudio no lugar da referência sintetizada.');
      setFile(null);
      setNoteLabel('');
      const fileInput = document.getElementById('ref-file') as HTMLInputElement | null;
      if (fileInput) fileInput.value = '';
    } catch (err) {
      setMsg(`Não consegui enviar: ${err instanceof Error ? err.message : 'erro desconhecido'}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4">
      <p className="font-extrabold">Enviar áudio ou vídeo de referência</p>
      <p className="text-sm text-stone-600">
        O áudio real do professor substitui o tom sintetizado na missão. Marque o instrumento: o aluno só
        ouve a versão do instrumento dele (ou a sua demonstração). Vídeos de embocadura usam o tipo
        &ldquo;Demonstração de embocadura&rdquo; e aparecem no espaço reservado da Aula 1.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-bold">
          Aula
          <select
            value={lessonId}
            onChange={(e) => {
              setLessonId(e.target.value);
              setMissionId('');
            }}
            className="mt-1 w-full rounded-xl border border-stone-300 p-3 font-normal"
          >
            {ALL_LESSONS.map((l) => (
              <option key={l.id} value={l.id}>
                Aula {l.number} — {l.title}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-bold">
          Missão (opcional — deixe em branco para a aula toda)
          <select
            value={missionId}
            onChange={(e) => setMissionId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 p-3 font-normal"
          >
            <option value="">— Aula toda —</option>
            {lesson?.missions.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-bold">
          Instrumento / origem
          <select
            value={instrument}
            onChange={(e) => setInstrument(e.target.value as Instrument | 'teacher')}
            className="mt-1 w-full rounded-xl border border-stone-300 p-3 font-normal"
          >
            <option value="alto">Sax alto</option>
            <option value="tenor">Sax tenor</option>
            <option value="teacher">Demonstração do professor</option>
          </select>
        </label>
        <label className="text-sm font-bold">
          Tipo de mídia
          <select
            value={mediaType}
            onChange={(e) => setMediaType(e.target.value as 'audio' | 'video')}
            className="mt-1 w-full rounded-xl border border-stone-300 p-3 font-normal"
          >
            <option value="audio">Áudio</option>
            <option value="video">Vídeo</option>
          </select>
        </label>
        <label className="text-sm font-bold">
          Tipo de conteúdo
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as 'note' | 'exercise' | 'embouchure_demo')}
            className="mt-1 w-full rounded-xl border border-stone-300 p-3 font-normal"
          >
            <option value="note">Nota isolada</option>
            <option value="exercise">Exercício / melodia</option>
            <option value="embouchure_demo">Demonstração de embocadura (vídeo)</option>
          </select>
        </label>
        <label className="text-sm font-bold">
          Rótulo (ex.: &ldquo;Dó — sax alto&rdquo;)
          <input
            type="text"
            value={noteLabel}
            onChange={(e) => setNoteLabel(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 p-3 font-normal"
            placeholder="O que é este áudio?"
          />
        </label>
      </div>
      <label className="text-sm font-bold">
        Arquivo ({mediaType === 'audio' ? 'áudio (mp3, wav, webm…)' : 'vídeo (mp4, webm…)'})
        <input
          id="ref-file"
          type="file"
          accept={mediaType === 'audio' ? 'audio/*' : 'video/*'}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="mt-1 w-full rounded-xl border border-stone-300 p-3 font-normal"
        />
      </label>
      {msg && <p className="text-sm font-bold text-stone-700">{msg}</p>}
      <button
        type="submit"
        disabled={uploading || !file}
        className="rounded-xl bg-stone-900 px-5 py-3 font-extrabold text-white hover:bg-stone-700 disabled:opacity-50"
      >
        {uploading ? 'Enviando…' : 'Enviar referência'}
      </button>
    </form>
  );
}
