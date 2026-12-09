'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function DeleteReferenceButton({ id, storagePath }: { id: string; storagePath: string }) {
  const [busy, setBusy] = useState(false);
  const [gone, setGone] = useState(false);
  if (gone) return null;
  return (
    <button
      onClick={async () => {
        if (!confirm('Excluir esta referência? Os alunos voltam a ouvir o tom sintetizado.')) return;
        setBusy(true);
        const supabase = createClient();
        await supabase.storage.from('reference-audios').remove([storagePath]);
        await supabase.from('reference_audios').delete().eq('id', id);
        setBusy(false);
        setGone(true);
      }}
      disabled={busy}
      className="rounded-xl bg-red-100 px-3 py-2 text-sm font-extrabold text-red-700 hover:bg-red-200 disabled:opacity-50"
    >
      Excluir
    </button>
  );
}
