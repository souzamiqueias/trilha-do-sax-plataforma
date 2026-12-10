import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { SetupNotice } from '@/components/ui';

// A página inicial lê a sessão para redirecionar quem já está logado.
export const instant = false;

export default async function Home() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
      redirect((profile as { role: string } | null)?.role === 'teacher' ? '/professor' : '/aluno');
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col justify-center px-4 py-10">
      <div className="text-center">
        <p className="text-5xl">🎷</p>
        <h1 className="mt-2 text-4xl font-extrabold text-ink">Trilha do Sax</h1>
        <p className="mx-auto mt-2 max-w-md text-lg text-muted">
          Um método de saxofone passo a passo, com missões curtas, prática guiada e o acompanhamento do
          professor. Do primeiro som à leitura fluente.
        </p>
      </div>

      {!isSupabaseConfigured() && (
        <div className="mt-6">
          <SetupNotice />
        </div>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/cadastro"
          className="flex-1 rounded-2xl bg-plum px-6 py-4 text-center text-lg font-extrabold text-white hover:bg-plum-dark"
        >
          Começar a trilha
        </Link>
        <Link
          href="/login"
          className="flex-1 rounded-2xl border-2 border-line bg-surface px-6 py-4 text-center text-lg font-extrabold text-ink hover:border-plum"
        >
          Já tenho conta — entrar
        </Link>
      </div>

      <div className="mt-10 grid gap-3 sm:grid-cols-3">
        {[
          { emoji: '🎯', title: 'Missões curtas', text: 'Atividades de 5–10 min: ouvir, praticar e conferir.' },
          { emoji: '🔥', title: 'Sequência e XP', text: 'Pratique todo dia, ganhe XP e mantenha a chama acesa.' },
          { emoji: '👨‍🏫', title: 'Professor junto', text: 'Suas gravações são ouvidas pelo professor, que valida seu domínio.' },
        ].map((c) => (
          <div key={c.title} className="rounded-2xl border border-line bg-surface p-4 text-center">
            <p className="text-2xl">{c.emoji}</p>
            <p className="mt-1 font-extrabold text-ink">{c.title}</p>
            <p className="text-sm text-muted">{c.text}</p>
          </div>
        ))}
      </div>

      <p className="mt-8 text-center text-sm text-muted">
        Método próprio do professor Miquéias — base em Pozzoli, Bona, Klose, DeVille, Rubank e Teal.
        <br />
        <Link href="/professor/entrar" className="underline">
          Acesso do professor
        </Link>
      </p>
    </main>
  );
}
