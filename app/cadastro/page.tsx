'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Instrument } from '@/lib/types';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [instrument, setInstrument] = useState<Instrument>('alto');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    const supabase = createClient();
    const { data, error: err } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name, instrument } },
    });
    setLoading(false);
    if (err) {
      setError(err.message.includes('already registered') ? 'Este e-mail já tem conta. Tente entrar.' : `Não consegui criar a conta: ${err.message}`);
      return;
    }
    // Se a confirmação de e-mail estiver desligada, a sessão já vem criada.
    if (data.session) {
      router.push('/aluno');
      router.refresh();
    } else {
      setNotice(
        'Conta criada! Confira seu e-mail e clique no link de confirmação para entrar. (Se o professor desligou a confirmação de e-mail no Supabase, você já pode entrar direto.)',
      );
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
      <p className="text-center text-4xl">🎷</p>
      <h1 className="mt-2 text-center text-3xl font-extrabold">Criar conta — aluno</h1>
      <p className="mt-1 text-center text-stone-600">
        Qual é o seu sax? Os áudios de referência mudam com o instrumento: um Dó escrito soa Mi♭ no alto e Si♭ no tenor.
      </p>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-3">
        <label className="text-sm font-bold text-stone-700">
          Seu nome
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 p-3 font-normal"
            placeholder="Como o professor deve te chamar?"
          />
        </label>
        <label className="text-sm font-bold text-stone-700">
          E-mail
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 p-3 font-normal"
            placeholder="voce@exemplo.com"
          />
        </label>
        <label className="text-sm font-bold text-stone-700">
          Senha (mínimo 6 caracteres)
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 p-3 font-normal"
            placeholder="Crie uma senha"
          />
        </label>
        <fieldset>
          <legend className="text-sm font-bold text-stone-700">Qual é o sax?</legend>
          <div className="mt-1 flex gap-2">
            {(
              [
                { value: 'alto', label: '🎷 Sax alto' },
                { value: 'tenor', label: '🎷 Sax tenor' },
              ] as const
            ).map((opt) => (
              <button
                type="button"
                key={opt.value}
                onClick={() => setInstrument(opt.value)}
                className={`flex-1 rounded-xl border-2 px-4 py-3 font-extrabold ${
                  instrument === opt.value
                    ? 'border-leaf bg-leaf-light/60 text-green-900'
                    : 'border-stone-300 bg-white text-stone-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-stone-500">Você pode trocar depois, na sua tela inicial.</p>
        </fieldset>
        {error && <p className="text-sm font-bold text-red-600">{error}</p>}
        {notice && <p className="rounded-xl bg-leaf-light/60 p-3 text-sm font-bold text-green-900">{notice}</p>}
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-leaf px-5 py-3 font-extrabold text-white hover:bg-leaf-dark disabled:opacity-50"
        >
          {loading ? 'Criando…' : 'Criar conta e começar'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-stone-600">
        Já tem conta?{' '}
        <Link href="/login" className="font-bold text-leaf-dark underline">
          Entrar
        </Link>
      </p>
    </main>
  );
}
