'use client';

import { dismissRecommendation } from '@/lib/actions';

export default function DismissRecommendationButton({ id }: { id: string }) {
  return (
    <button
      onClick={async () => {
        await dismissRecommendation(id);
      }}
      className="shrink-0 rounded-lg bg-white/5 px-2 py-1 text-xs font-bold text-muted hover:bg-white/10"
    >
      Dispensar
    </button>
  );
}
