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
    <div className="flex items-center gap-2">
      <span className="text-sm font-bold text-stone-600">Meu sax:</span>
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
          className={`rounded-lg px-3 py-1.5 text-sm font-bold ${
            value === opt.value ? 'bg-leaf text-white' : 'bg-stone-200 text-stone-700'
          }`}
        >
          {opt.label}
        </button>
      ))}
      {saved && <span className="text-xs font-bold text-green-700">Salvo ✓</span>}
      <span className="text-xs text-stone-500">
        (Dó escrito soa {value === 'alto' ? 'Mi♭ no alto' : 'Si♭ no tenor'})
      </span>
    </div>
  );
}
