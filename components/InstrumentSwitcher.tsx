'use client';

import { useState } from 'react';
import { setInstrument } from '@/lib/actions';
import type { Instrument } from '@/lib/types';

export default function InstrumentSwitcher({ current }: { current: Instrument | null }) {
  const [value, setValue] = useState<Instrument>(current ?? 'alto');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const change = async (inst: Instrument) => {
    setValue(inst);
    setSaving(true);
    const res = await setInstrument(inst);
    setSaving(false);
    setSaved(res.ok);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-bold text-muted">Meu sax:</span>
      {(
        [
          { value: 'alto', label: 'Alto' },
          { value: 'tenor', label: 'Tenor' },
        ] as const
      ).map((opt) => (
        <button
          key={opt.value}
          onClick={() => change(opt.value)}
          disabled={saving}
          className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${
            value === opt.value ? 'bg-plum text-white shadow-lg shadow-plum/30' : 'bg-white/5 text-muted hover:bg-white/10 hover:text-ink'
          }`}
        >
          {opt.label}
        </button>
      ))}
      {saved && <span className="text-xs font-bold text-green-400">Salvo ✓</span>}
      <span className="text-xs text-muted">
        (Dó escrito soa {value === 'alto' ? 'Mi♭ no alto' : 'Si♭ no tenor'})
      </span>
    </div>
  );
}
