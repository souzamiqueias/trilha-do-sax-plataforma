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
      className="rounded-lg bg-stone-200 px-3 py-1.5 text-sm font-bold text-stone-700 hover:bg-stone-300"
    >
      Sair
    </button>
  );
}
