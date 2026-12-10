'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

/**
 * "Esqueci a senha": pede o e-mail e envia o link de recuperação do Supabase
 * (via o SMTP próprio, já configurado). O link leva para /redefinir-senha.
 * Por segurança, a mensagem de sucesso é a mesma exista a conta ou não.
 */
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const supabase = createClient();
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    });
    setLoading(false);
    if (err) {
      setError('Não consegui enviar o e-mail. Confira o endereço e tente de novo.');
      return;
    }
    setSent(true);
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
      <p className="text-center text-4xl">🔑</p>
      <h1 className="mt-2 text-center text-3xl font-extrabold">Esqueci a senha</h1>
      <p className="mt-1 text-center text-stone-600">
        Digite o e-mail da sua conta. Vamos enviar um link para criar uma senha nova.
      </p>
      {sent ? (
        <div className="mt-6 rounded-xl bg-leaf-light/60 p-4 text-sm font-bold text-green-900">
          <p>Se esse e-mail tem conta, o link de recuperação já foi enviado.</p>
          <p className="mt-2 font-normal">
            Confira a caixa de entrada (e o spam). O link vale por 1 hora — clique nele e crie a
            senha nova na mesma hora.
          </p>
          <p className="mt-4 text-center">
            <Link href="/login" className="font-bold text-leaf-dark underline">
              Voltar para o login
            </Link>
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-6 flex flex-col gap-3">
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
          {error && <p className="text-sm font-bold text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-leaf px-5 py-3 font-extrabold text-white hover:bg-leaf-dark disabled:opacity-50"
          >
            {loading ? 'Enviando…' : 'Enviar link de recuperação'}
          </button>
        </form>
      )}
      <p className="mt-4 text-center text-sm text-stone-600">
        Lembrou a senha?{' '}
        <Link href="/login" className="font-bold text-leaf-dark underline">
          Entrar
        </Link>
      </p>
    </main>
  );
}
