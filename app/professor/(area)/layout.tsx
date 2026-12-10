import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import SignOutButton from '@/components/SignOutButton';
import { SetupNotice } from '@/components/ui';

// Área logada: a página lê a sessão (cookies) e não pode ser pré-renderizada.
//
// ATENÇÃO: este layout fica dentro do grupo de rotas (area) de propósito.
// A página de login do professor (/professor/entrar) NÃO pode ficar aqui
// dentro: o guarda redireciona quem não está logado para /professor/entrar
// e, se a própria página de login estivesse sob o guarda, o redirecionamento
// apontaria para ela mesma — a rota renderizava em branco (confirmado
// 2026-12-10). Login fica fora do guarda; só as páginas logadas ficam aqui.
export const instant = false;

export default async function ProfessorLayout({ children }: { children: React.ReactNode }) {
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
  if (!user) redirect('/professor/entrar');
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if ((profile as { role: string } | null)?.role !== 'teacher') redirect('/professor/entrar');

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-stone-900 text-white">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-3">
          <Link href="/professor" className="text-xl font-extrabold">
            👨‍🏫 Teacher Studio
          </Link>
          <nav className="flex items-center gap-1 text-sm font-bold">
            <Link href="/professor" className="rounded-lg px-3 py-1.5 hover:bg-stone-700">
              Alunos
            </Link>
            <Link href="/professor/audios" className="rounded-lg px-3 py-1.5 hover:bg-stone-700">
              Áudios de referência
            </Link>
            <span className="ml-2">
              <SignOutButton />
            </span>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl px-4 py-6">{children}</main>
    </div>
  );
}
