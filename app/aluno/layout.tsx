import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import SignOutButton from '@/components/SignOutButton';
import { SetupNotice } from '@/components/ui';

// Área logada: a página lê a sessão (cookies) e não pode ser pré-renderizada.
export const instant = false;

export default async function AlunoLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-10">
        <SetupNotice />
      </main>
    );
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if ((profile as { role: string } | null)?.role === 'teacher') redirect('/professor');

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3">
          <Link href="/aluno" className="text-xl font-extrabold text-stone-900">
            🎷 Trilha do Sax
          </Link>
          <nav className="flex items-center gap-1 text-sm font-bold">
            <Link href="/aluno" className="rounded-lg px-3 py-1.5 hover:bg-stone-100">
              Trilha
            </Link>
            <Link href="/aluno/competencias" className="rounded-lg px-3 py-1.5 hover:bg-stone-100">
              Competências
            </Link>
            <Link href="/aluno/pratica" className="rounded-lg px-3 py-1.5 hover:bg-stone-100">
              Prática livre
            </Link>
            <SignOutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-6">{children}</main>
    </div>
  );
}
