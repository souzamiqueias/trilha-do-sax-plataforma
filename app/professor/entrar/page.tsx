'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { maybePromoteTeacher } from '@/lib/actions';
import PasswordField from '@/components/PasswordField';

/**
 * Login separado do professor: usa a mesma autenticação, mas só deixa
 * entrar quem tem papel de professor. Alunos são barrados aqui.
 */
export default function TeacherLoginPage() {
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
    if (err) {
      setLoading(false);
      setError('E-mail ou senha inválidos.');
      return;
    }
    await maybePromoteTeacher();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      setError('Não consegui confirmar seu login. Tente de novo.');
      return;
    }
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    setLoading(false);
    if ((profile as { role: string } | null)?.role !== 'teacher') {
      await supabase.auth.signOut();
      setError(
        'Esta conta é de aluno, não de professor. Para virar professor, rode o comando SQL do passo 4 do README (ou configure TEACHER_EMAIL + service_role) e tente de novo.',
      );
      return;
    }
    router.push('/professor');
    router.refresh();
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
      <p className="text-center text-4xl">👨‍🏫</p>
      <h1 className="mt-2 text-center text-3xl font-extrabold">Entrar — professor</h1>
      <p className="mt-1 text-center text-muted">
        Acesso ao Teacher Studio: alunos, gravações, validações e áudios de referência.
      </p>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-3">
        <label className="text-sm font-bold text-ink">
          E-mail
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-xl border border-line p-3 font-normal"
            placeholder="professor@exemplo.com"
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
          className="rounded-2xl bg-plum px-5 py-3 font-extrabold text-white shadow-lg shadow-plum/30 hover:bg-plum-dark disabled:opacity-50"
        >
          {loading ? 'Entrando…' : 'Entrar no Teacher Studio'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        É aluno?{' '}
        <Link href="/login" className="font-bold text-plum-light underline">
          Entrar como aluno
        </Link>
      </p>
    </main>
  );
}
