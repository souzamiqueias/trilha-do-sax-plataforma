'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { maybePromoteTeacher } from '@/lib/actions';
import PasswordField from '@/components/PasswordField';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const supabase = createClient();
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (err) {
      setError('E-mail ou senha inválidos. Confira e tente de novo.');
      return;
    }
    await maybePromoteTeacher();
    router.push('/aluno');
    router.refresh();
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
      <p className="text-center text-4xl">🎷</p>
      <h1 className="mt-2 text-center text-3xl font-extrabold">Entrar — aluno</h1>
      <p className="mt-1 text-center text-muted">Acesse sua trilha com e-mail e senha.</p>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-3">
        <label className="text-sm font-bold text-ink">
          E-mail
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-xl border border-line p-3 font-normal"
            placeholder="voce@exemplo.com"
          />
        </label>
        <PasswordField
          label="Senha"
          value={password}
          onChange={setPassword}
          placeholder="Sua senha"
          autoComplete="current-password"
        />
        <p className="text-right text-sm">
          <Link href="/recuperar-senha" className="font-bold text-plum-light underline">
            Esqueci a senha
          </Link>
        </p>
        {error && <p className="text-sm font-bold text-red-400">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-plum px-5 py-3 font-extrabold text-white hover:bg-plum-dark disabled:opacity-50"
        >
          {loading ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        Ainda não tem conta?{' '}
        <Link href="/cadastro" className="font-bold text-plum-light underline">
          Criar conta
        </Link>
      </p>
      <p className="mt-2 text-center text-sm text-muted">
        É professor?{' '}
        <Link href="/professor/entrar" className="underline">
          Entrar como professor
        </Link>
      </p>
    </main>
  );
}
