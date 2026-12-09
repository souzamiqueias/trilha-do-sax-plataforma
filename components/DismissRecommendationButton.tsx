'use client';

import { dismissRecommendation } from '@/lib/actions';

export default function DismissRecommendationButton({ id }: { id: string }) {
  return (
    <button
      onClick={async () => {
        await dismissRecommendation(id);
      }}
      className="shrink-0 rounded-lg bg-stone-100 px-2 py-1 text-xs font-bold text-stone-600 hover:bg-stone-200"
    >
      Dispensar
    </button>
  );
}
