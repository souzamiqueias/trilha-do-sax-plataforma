'use client';

import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function SignOutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await createClient().auth.signOut();
        router.push('/');
        router.refresh();
      }}
      className="rounded-lg px-3 py-1.5 text-sm font-bold text-muted hover:bg-white/10 hover:text-ink"
    >
      Sair
    </button>
  );
}
